import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuadraticRow,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactWrench } from "./IContactWrench";
import { prepareLevelFrame } from "./prepareLevelFrame";

/**
 * Find the least squared forces of the corners that give a force and a moment, where
 * contacts push against each other.
 *
 * The goal is the sum over the contacts of `n sum(|f|^2)`, `n` the number of corners.
 * Each round friction cone begins with planes that touch it. Where an answer lies
 * outside a cone, the plane that touches it there joins the program. So does one for the
 * corners that together pull more than their contact can. A contact that slides has no cone but
 * the one direction of its friction in motion.
 *
 * @param centre The point that the moment is about.
 * @param scale A length that measures the contacts, metres.
 * @param size Nonzero force used to scale the program, newtons.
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
): readonly Vector[][] | "undecided" | undefined {
  const corners = contacts.flatMap((contact, index) =>
    contact.corners.map((point) => ({
      contact,
      index,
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
  for (
    const [index, { normal, share, force: stated, most, passes }] of
    contacts.entries()
  ) {
    const own: readonly number[] = corners.flatMap(
      (one, corner) => (one.index === index ? [corner] : []),
    );
    const length: number = V.length(force);
    if (share !== null && length > 0) {
      const part: number = share * length / size;
      bind(
        own.map((corner) => [corner, V.scale(force, 1 / length)]),
        part,
        part,
      );
    }
    if (normal && (stated !== null || most !== null)) {
      if (stated !== null && most !== null && stated > most) return undefined;
      const upper: number =
        stated !== null && most !== null
          ? Math.min(stated, most)
          : stated !== null
            ? stated
            : most!;
      bind(
        own.map((corner) => [corner, normal]),
        stated === null ? null : stated / size,
        upper / size,
      );
    }
    if (passes && (passes.least > -Infinity || passes.most < Infinity))
      bind(own.map((corner) => [corner, passes.along]), passes.least > -Infinity ? passes.least / size : null, passes.most < Infinity ? passes.most / size : null);
  }
  for (
    const [corner, { contact: { normal, friction, pull, slides } }] of
    corners.entries()
  ) {
    if (!normal || pull === Infinity) continue;
    bind([[corner, normal]], -(pull ?? 0) / size, null);
    if (slides) {
      if (pull === Infinity) continue;
      bind([[corner, V.cross(normal, slides.against)]], 0, 0);
      bind(
        [[corner, V.addScaled(slides.against, normal, -slides.friction)]],
        0,
        slides.friction * (pull ?? 0) / size,
      );
      if (pull) bind([[corner, slides.against]], 0, null);
      continue;
    }
    if (friction === Infinity) continue;
    const { leave } = prepareLevelFrame(normal);
    if (!friction) {
      bind([[corner, leave({ x: 1, y: 0, z: 0 })]], 0, 0);
      bind([[corner, leave({ x: 0, y: 0, z: 1 })]], 0, 0);
    } else
      for (let plane: number = 0; plane < PLANES; ++plane) {
        const angle: number = (2 * Math.PI * plane) / PLANES;
        bind(
          [
            [
              corner,
              leave({ x: Math3.cos(angle), y: -friction, z: Math3.sin(angle) }),
            ],
          ],
          null,
          friction * (pull ?? 0) / size,
        );
      }
  }

  for (let round: number = 0; round < ROUNDS; ++round) {
    const { status, primal } = Math3.solveQuadraticProgram({
      diagonal,
      linear: diagonal.map(() => 0),
      rows,
    });
    if (status !== 1) return status === 2 ? undefined : "undecided";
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
    for (
      const [index, { normal, friction: held, pull, slides, corners: { length: count } }] of
      contacts.entries()
    ) {
      if (!normal || !pull || pull === Infinity || count === 1) continue;
      const friction: number | null = slides ? slides.friction : held;
      const terms: (readonly [corner: number, way: Vector])[] = [];
      let need: number = 0;
      for (const [corner, one] of corners.entries()) {
        if (one.index !== index) continue;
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
    if (rows.length === known)
      return contacts.map((_, index) => forces.flatMap((one, corner) => (corners[corner]!.index === index ? [V.scale(one, size)] : [])));
  }
  return "undecided";
}

/** Planes around each friction cone at the begin. More are laid where they are passed. */
const PLANES: number = 32;

/**
 * Share, without a unit, of the whole force by which a side force may pass its friction, and a contact its
 * pull. The region has decided with the round cones before whether the bodies stand.
 */
const SLIDE: number = 1e-3;

/** Programs after which the search ends. Two were the most that 150 sets of contacts took. */
const ROUNDS: number = 40;
