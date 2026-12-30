import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieQuadraticRow,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactWrench } from "./IContactWrench";
import { leastUnderRows } from "./leastUnderRows";
import { prepareLevelFrame } from "./prepareLevelFrame";

/**
 * Find the least squared forces of the corners that give a force and a moment, where
 * contacts push against each other.
 *
 * The goal is the sum over the contacts of `n sum(|f|^2)`, `n` the number of corners.
 * Where an answer lies outside a round friction cone, the plane that touches the cone there joins
 * the rows. So does one for the corners that together pull more than their contact can. A
 * contact that slides has no cone but the one direction of its friction in motion.
 *
 * Few planes of each cone hold an answer, so only those join that an answer passes. Where they contradict each
 * other already, no forces do.
 *
 * @param centre The point that the moment is about.
 * @param scale A length that measures the contacts, metres.
 * @param size Nonzero force used to scale the program, newtons.
 * @param witness Whether to return the individual corner forces after proving feasibility.
 * @returns The force of each corner, contact by contact, newtons, or nothing where they
 *   cannot give it. An inconclusive search returns `undecided`.
 * @reference Kelley, The Cutting-Plane Method for Solving Convex Programs, Journal of
 *   the Society for Industrial and Applied Mathematics 8(4), 1960: planes are added
 *   where an answer passes a convex set.
 */
export function braceMassLoad(
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  { force, moment }: Pick<IContactWrench, "force" | "moment">,
  centre: Vector,
  scale: number,
  size: number,
  witness: boolean = true,
): readonly Vector[][] | "undecided" | undefined {
  const corners = contacts.flatMap((contact) =>
    contact.corners.map((point) => ({
      contact,
      arm: V.scale(V.subtract(point, centre), 1 / scale),
    })),
  );
  const diagonal: number[] = corners.flatMap(({ contact }) =>
    new Array<number>(3).fill(2 * contact.corners.length),
  );
  const rows: IAutoMovieQuadraticRow[] = [];

  /** Bound the sum of products of corner forces with directions. */
  function bind(
    terms: readonly (readonly [corner: number, way: Vector])[],
    lower: number | null,
    upper: number | null,
  ): void {
    rows.push({
      indices: terms.flatMap(([corner]) => [
        3 * corner,
        3 * corner + 1,
        3 * corner + 2,
      ]),
      weights: terms.flatMap(([, way]) => [way.x, way.y, way.z]),
      lower,
      upper,
    });
  }

  for (
    const way of
    [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ]
  ) {
    const pushed: number = V.dot(force, way) / size;
    const turned: number = V.dot(moment, way) / (size * scale);
    bind(
      corners.map((_, corner) => [corner, way]),
      pushed,
      pushed,
    );
    bind(
      corners.map(({ arm }, corner) => [corner, V.cross(way, arm)]),
      turned,
      turned,
    );
  }
  const length: number = V.length(force);
  const direction: Vector | null = length > 0 ? V.scale(force, 1 / length) : null;
  let next: number = 0;
  for (const { normal, share, force: stated, most, passes, corners: points } of contacts) {
    const first: number = next;
    next += points.length;
    const total = (way: Vector, low: number | null, high: number | null): void =>
      bind(points.map((_, offset) => [first + offset, way]), low, high);
    if (share !== null && direction) {
      const part: number = share * length / size;
      total(direction, part, part);
    }
    if (normal && (stated !== null || most !== null)) {
      if (stated !== null && most !== null && stated > most) return undefined;
      const upper: number =
        stated !== null && most !== null
          ? Math.min(stated, most)
          : stated !== null
            ? stated
            : most!;
      total(normal, stated === null ? null : stated / size, upper / size);
    }
    if (passes && (passes.least > -Infinity || passes.most < Infinity))
      total(passes.along, passes.least > -Infinity ? passes.least / size : null, passes.most < Infinity ? passes.most / size : null);
  }
  next = 0;
  for (const { normal, friction, pull, slides, corners: points } of contacts) {
    const first: number = next;
    next += points.length;
    if (!normal || pull === Infinity) continue;
    const frame = !slides && !friction ? prepareLevelFrame(normal) : null;
    const across = slides ? V.cross(normal, slides.against) : frame?.leave({ x: 1, y: 0, z: 0 });
    const along = slides
      ? V.addScaled(slides.against, normal, -slides.friction)
      : frame?.leave({ x: 0, y: 0, z: 1 });
    for (let corner = first; corner < next; ++corner) {
      bind([[corner, normal]], -(pull ?? 0) / size, null);
      if (!across || !along) continue;
      bind([[corner, across]], 0, 0);
      bind([[corner, along]], 0, slides ? slides.friction * (pull ?? 0) / size : 0);
      if (slides && pull) bind([[corner, slides.against]], 0, null);
    }
  }

  for (let round: number = 0; round < ROUNDS; ++round) {
    const primal: ReturnType<typeof leastUnderRows> = leastUnderRows(
      diagonal,
      rows,
    );
    // Every plane holds the whole cone, so what contradicts some of them contradicts the cones.
    if (primal === "none") return undefined;
    if (primal === "undecided") return primal;
    const forces: readonly Vector[] = corners.map((_, corner) => ({
      x: primal[3 * corner]!,
      y: primal[3 * corner + 1]!,
      z: primal[3 * corner + 2]!,
    }));
    const known: number = rows.length;
    for (
      const [corner, { contact: { normal, friction, pull, slides } }] of
      corners.entries()
    ) {
      if (!normal || slides || !friction || friction === Infinity) continue;
      const along: number = V.dot(forces[corner]!, normal);
      const aside: Vector = V.addScaled(forces[corner]!, normal, -along);
      const slide: number = V.length(aside);
      if (slide > friction * (along + (pull ?? 0) / size) + SLIDE)
        bind([[corner, V.addScaled(V.scale(aside, 1 / slide), normal, -friction)]], null, friction * (pull ?? 0) / size);
    }
    // What the corners of a contact need of its pull is at most the whole pull.
    next = 0;
    for (const { normal, friction: held, pull, slides, corners: { length: count } } of contacts) {
      const first: number = next;
      next += count;
      if (!normal || !pull || pull === Infinity || count === 1) continue;
      const friction: number | null = slides ? slides.friction : held;
      const terms: (readonly [corner: number, way: Vector])[] = [];
      let need: number = 0;
      for (let corner = first; corner < next; ++corner) {
        const along: number = V.dot(forces[corner]!, normal);
        const aside: Vector = slides
          ? V.scale(
              slides.against,
              Math.max(0, V.dot(forces[corner]!, slides.against)),
            )
          : V.addScaled(forces[corner]!, normal, -along);
        const slide: number = friction && friction < Infinity
          ? V.length(aside)
          : 0;
        const part: number = slide > 0 ? slide / friction! - along : -along;
        if (part <= 0) continue;
        need += part;
        terms.push([
          corner,
          V.addScaled(
            V.scale(aside, slide > 0 ? 1 / (slide * friction!) : 0),
            normal,
            -1,
          ),
        ]);
      }
      if (need > pull / size + SLIDE) bind(terms, null, pull / size);
    }
    if (rows.length === known) {
      if (!witness) return [];
      next = 0;
      return contacts.map(({ corners: points }) => points.map(() => V.scale(forces[next++]!, size)));
    }
  }
  return "undecided";
}

/**
 * Share, without a unit, of the whole force by which a side force may pass its friction, and a contact its
 * pull. The region has decided with the round cones before whether the bodies stand.
 */
const SLIDE: number = 1e-3;

/** Rounds of planes after which the search ends. */
const ROUNDS: number = 40;
