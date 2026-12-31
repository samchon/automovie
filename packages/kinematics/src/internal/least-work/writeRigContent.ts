import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigComfort,
  IAutoMovieRigJointMotion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyImage } from "./IBodyImage";
import type { IContent } from "./IContent";
import type { IProblemNames } from "./IProblemNames";
import type { IProblemView } from "./IProblemView";
import type { ISpanProblem } from "./ISpanProblem";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinateTolerance } from "./coordinateTolerance";
import { imageValue } from "./imageValue";
import { mapDirection } from "./mapDirection";
import { numbersInOrder } from "./numbersInOrder";
import { problemValue } from "./problemValue";

/**
 * Write the links and joints that are read with their lengths, axes, ranges, costs and
 * couplings, without a name. `false` when one of them has no image.
 *
 * The joint of an image is written as the rig states it there. Where the other side of the
 * rig is longer, wider or stiffer, an origin, an axis or a bound tells it.
 */
export function writeRigContent(
  content: IContent,
  { props: { staging }, image: { hand, bodies }, rigNumber }: IProblemView,
  { body, free, open }: ISpanProblem.IBody,
  names: IProblemNames,
): boolean {
  const { rig } = staging.bodies[body]!;
  const image: IBodyImage = bodies.get(body)!;
  const local = (coordinate: number): number => names.coordinates.get(
    coordinate,
  )!;

  for (const link of numbersInOrder(names.links)) {
    const { parent, joint, first, count } = rig.links[link]!;
    content.text("link", names.links.get(parent) ?? -1);
    content.place(image.origins[link]!);
    if (joint < 0) continue;
    const { frame } = rig.rig.joints![rig.links[image.links[link]!]!.joint]!;
    content.place(frame.position);
    content.attitude(frame.rotation);
    const { motion } = rig.rig.joints![joint]!;
    for (let slot: number = 0; slot < count; ++slot)
      if (
      names.coordinates.has(first + slot)
    )
      writeCoordinate(first + slot, motion, slot);
    if (
      motion.type === "ball" &&
      motion.border !== undefined &&
      (names.coordinates.has(first) ||
      names.coordinates.has(first + 1))
    ) {
      const { pole, from, rows } = motion.border;
      content.text("border");
      for (const direction of [motion.axis, pole, from])
        writeDirection(content, link, direction);
      // The azimuth goes round the pole, so a mirror counts it the other way.
      content.sorted(
        rows.map(
          ({ at, most }) => (part: IContent): void =>
            part.values("deg", hand > 0 || at === 0 ? at : 360 - at, most),
        ),
      );
    }
    if (motion.type === "ball" && motion.twistBySwing !== undefined) {
      const factorOf = (kind: IAutoMovieResolvedCoordinate["motion"]): number =>
        image.factors[rig.coordinates.findIndex(
          (one): boolean => one.link === link && one.motion === kind,
        )]!;
      const [x, y, twist] = [
        factorOf("swing-x"),
        factorOf("swing-y"),
        factorOf("twist"),
      ];
      content.sorted(
        motion.twistBySwing.map(
          (row) => (part: IContent): void =>
            part.values(
              "deg",
              imageValue(x, row.x),
              imageValue(y, row.y),
              ...bounds(twist, row.range.least, row.range.most),
            ),
        ),
      );
    }
  }
  for (const coordinate of numbersInOrder(names.coordinates))
    if (
    rig.coordinates[coordinate]!.link <
    0
  )
    writeCoordinate(coordinate, null, 0);

  // A shift is dear by its length over the reach of the whole body, which no single link tells.
  if (
    free ||
    open.some((one: number): boolean => rig.coordinates[one]!.unit === "m")
  )
    content.text("rig", rigNumber(rig));
  if (
    hand < 0 &&
    rig.couplings.some((one) => one.type === "loop" && counts(one))
  )
    return false;
  content.sorted(
    rig.couplings.filter(counts).map(
      (one) => (part: IContent): void => writeCoupling(part, one),
    ),
  );
  content.sorted(
    rig.shares.filter((share): boolean => names.coordinates.has(share.coordinates[0]!)).map(
      (share) => (part: IContent): void => {
        part.sorted(
          Array.from(
            share.coordinates,
            (one: number, slot: number) => (each: IContent): void => {
              each.text(local(one));
              if (share.shares !== null) each.ratios(share.shares[slot]!);
            },
          ),
        );
      },
    ),
  );
  content.sorted(rig.ends.flatMap((one, end: number) => {
    const read: boolean = names.links.has(one.from) && one.links.every((
      link: number,
    ): boolean => names.links.has(link));
    const [own, other] = [frameOf(one.site), frameOf(siteOf(one.site))];
    return read && own !== null && other !== null ? [(part: IContent): void => writeEnd(part, end, own, other)] : [];
  }));
  return true;

  function writeCoordinate(
    coordinate: number,
    motion: IAutoMovieRigJointMotion | null,
    slot: number,
  ): void {
    const { link, motion: kind, unit, least, most, rest, by }: IAutoMovieResolvedCoordinate = rig.coordinates[coordinate]!;
    const factor: number = image.factors[coordinate]!;
    content.text(kind);
    if (motion !== null) {
      const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
        axisOf(motion, kind, slot),
        factor,
      );
      const { x, y, z } = kind === "slide"
        ? mapDirection(hand, image.turns[link]!, axis)
        : AutoMovieGeometryQuaternion.rotateVector(image.turns[link]!, axis);
      content.ratios(x, y, z);
    }
    content.values(
      unit,
      ...bounds(factor, least, most),
      imageValue(factor, rest),
      coordinateTolerance(rig, coordinate, staging.staging.tolerance),
    );
    if (by !== null) {
      const other: number = image.factors[by.coordinate]!;
      const rows: readonly (readonly number[])[] = Array.from({ length: by.rows.length / 3 }, (
        _,
        row: number,
      ): readonly number[] =>
        [imageValue(other, by.rows[3 * row]!), ...bounds(factor, by.rows[3 * row + 1]!, by.rows[3 * row + 2]!)]);
      content.text("by", local(by.coordinate));
      content.ratios(...rising(rows, other).flat());
    }
    const freedom = coordinateFreedom(rig, coordinate);
    if (freedom === null) return;
    if (freedom.comfort !== undefined) writeComfort(freedom.comfort, factor);
    for (const limit of [freedom.speed, freedom.acceleration]) {
      content.text(limit === undefined ? "free" : "bound");
      if (limit === undefined) continue;
      content.ratios(limit);
      if (open.includes(coordinate)) content.lasts();
    }
  }

  /** A direction in the frame of a joint, as its image has it. */
  function writeDirection(
    part: IContent,
    link: number,
    direction: IAutoMovieVector3,
  ): void {
    const { x, y, z } = mapDirection(hand, image.turns[link]!, direction);
    part.ratios(x, y, z);
  }

  function writeComfort(comfort: IAutoMovieRigComfort, factor: number): void {
    content.text(comfort.type);
    if (comfort.type === "square")
      content.ratios(...(factor > 0 ? [comfort.below, comfort.above] : [comfort.above, comfort.below]));
    else content.ratios(...rising(comfort.rows.map((
      { at, slope },
    ): readonly number[] => [imageValue(factor, at), imageValue(factor, slope)]), factor).flat());
  }

  function counts(coupling: IAutoMovieResolvedRig.ICoupling): boolean {
    switch (coupling.type) {
      case "sum":
        return names.coordinates.has(coupling.coordinates[0]!);
      case "table":
      case "rod":
        return names.coordinates.has(coupling.leader);
      case "swing":
        return names.coordinates.has(coupling.ball);
      case "latch":
        return names.coordinates.has(coupling.locked);
      case "loop":
        return names.links.has(coupling.a.link) &&
        names.links.has(coupling.b.link);
    }
  }

  function writeCoupling(
    part: IContent,
    coupling: IAutoMovieResolvedRig.ICoupling,
  ): void {
    part.text(coupling.type);
    switch (coupling.type) {
      case "sum": {
        // The same sum may be stated with every sign turned over, so the first factor is made positive.
        const tableOf = (slot: number): IAutoMovieResolvedRig.IRows | null =>
          coupling.tables?.[slot] ?? null;
        const timesOf = (slot: number): number => coupling.times?.[slot] ?? -1;
        const factors: readonly number[] = Array.from(
          coupling.coordinates,
          (one: number, slot: number): number =>
            coupling.factors[slot]! *
            (tableOf(slot) === null ? image.factors[one]! : 1) *
            (timesOf(slot) < 0 ? 1 : image.factors[timesOf(slot)]!),
        );
        const leading: number = Array.from(coupling.coordinates.keys()).reduce((
          first: number,
          slot: number,
        ): number =>
          (local(coupling.coordinates[slot]!) < local(coupling.coordinates[first]!) ? slot : first), 0);
        const over: number = factors[leading]! < 0 ? -1 : 1;
        part.sorted(
          factors.map(
            (factor: number, slot: number) => (each: IContent): void => {
              const one: number = coupling.coordinates[slot]!;
              const table: IAutoMovieResolvedRig.IRows | null = tableOf(slot);
              each.text(local(one));
              each.ratios(over * factor);
              if (table !== null) {
                each.text("table", table.repeats);
                each.ratios(...pairs(table.rows, image.factors[one]!, 1));
              }
              if (timesOf(slot) >= 0) each.text("times", local(timesOf(slot)));
            },
          ),
        );
        part.ratios(...bounds(over, coupling.least, coupling.most));
        return;
      }
      case "table": {
        const { leader, follower, rows, repeats } = coupling;
        part.text(local(leader), local(follower), repeats === true);
        part.ratios(
          ...pairs(rows, image.factors[leader]!, image.factors[follower]!),
        );
        return;
      }
      case "rod": {
        // A crank that is counted the other way has its line on the other side.
        const { leader, follower, crank, rod, offset, dead } = coupling;
        const leads: number = image.factors[leader]!;
        part.text(local(leader), local(follower));
        part.ratios(
          crank,
          rod,
          leads * offset,
          leads * dead,
          image.factors[follower]!,
        );
        return;
      }
      case "swing": {
        const { ball, follower, from, rows } = coupling;
        const { link } = rig.coordinates[ball]!;
        const { motion } = rig.rig.joints![rig.links[link]!.joint]!;
        const factor: number = image.factors[follower]!;
        part.text(local(ball), local(ball + 1), local(follower));
        if (motion.type === "ball") writeDirection(part, link, motion.axis);
        writeDirection(part, link, from);
        part.ratios(
          ...Array.from(rows, (one: number, index: number): number => index % 2 === 0 ? one : imageValue(factor, one)),
        );
        return;
      }
      case "latch":
        part.text(local(coupling.locked), local(coupling.by));
        part.ratios(
          ...bounds(image.factors[coupling.by]!, coupling.least, coupling.most),
        );
        return;
      case "loop":
        for (const { link, transform } of [coupling.a, coupling.b]) {
          part.text(names.links.get(link)!);
          part.place(transform.position);
          part.attitude(transform.rotation);
        }
        part.text(problemValue(coupling.hold));
    }
  }

  /** Where a chain rests and what decides its free turn, in the frame of the link at which it begins. */
  function writeEnd(
    part: IContent,
    end: number,
    own: IAutoMovieRigidTransform,
    other: IAutoMovieRigidTransform,
  ): void {
    const { from, site, bend } = rig.ends[end]!;
    const { rest, hangs, bend: rule } = rig.rig.ends![end]!;
    const { multiply, inverse } = AutoMovieGeometryQuaternion;
    const link: number = rig.sites[site]!.link;
    const turn: IAutoMovieQuaternion = image.turns[from]!;
    const mapPlace = (place: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.add(
      image.origins[from]!,
      mapDirection(hand, turn, place),
    );
    // The frame of the site lies otherwise in that of its image, and that turn is taken along.
    const behind: IAutoMovieQuaternion = multiply(
      multiply(inverse(own.rotation), inverse(image.turns[link]!)),
      other.rotation,
    );
    part.text(
      names.links.get(from)!,
      names.links.get(link)!,
      names.links.get(bend) ?? -1,
      hangs === true,
    );
    part.place(
      AutoMovieGeometryVector3.add(
        image.origins[link]!,
        mapDirection(hand, image.turns[link]!, own.position),
      ),
    );
    part.place(mapPlace(rest.position));
    part.attitude(multiply(multiply(turn, rest.rotation), behind));
    if (rule === undefined) return;
    part.text(rule.type);
    const rows = rule.type === "table"
      ? rule.rows
      : [{ place: null, direction: rule.direction }];
    for (const { place, direction } of rows) {
      if (place !== null) part.place(mapPlace(place));
      const { x, y, z } = mapDirection(hand, turn, direction);
      part.ratios(x, y, z);
    }
  }

  /** Frame of a site in its link, or `null` for one on a loose part. */
  function frameOf(site: number): IAutoMovieRigidTransform | null {
    const { on } = rig.rig.sites![site]!;
    return on.type === "link" ? on.frame : null;
  }

  function siteOf(site: number): number {
    return image.symmetry < 0
      ? site
      : rig.symmetries[image.symmetry]!.sites[site]!;
  }
}

/** The axis about or along which one coordinate of a joint moves its link. */
function axisOf(
  motion: IAutoMovieRigJointMotion,
  kind: IAutoMovieResolvedCoordinate["motion"],
  slot: number,
): IAutoMovieVector3 {
  if (motion.type === "axes") return motion.axes[slot]!.direction;
  if (kind === "twist") return motion.axis;
  return kind === "swing-x"
    ? motion.side
    : AutoMovieGeometryVector3.cross(motion.axis, motion.side);
}

/** Bounds of a value times 1 or -1. */
function bounds(
  factor: number,
  least: number,
  most: number,
): readonly [number, number] {
  return factor > 0 ? [least, most] : [imageValue(factor, most), imageValue(factor, least)];
}

/** The rows of a table of two columns, each column times 1 or -1, with the first one rising. */
function pairs(
  rows: Float64Array,
  first: number,
  second: number,
): readonly number[] {
  return rising(
    Array.from({ length: rows.length / 2 }, (_, row) => [
      imageValue(first, rows[2 * row]!),
      imageValue(second, rows[2 * row + 1]!),
    ]),
    first,
  ).flat();
}

/** Rows of a table whose argument was turned over stand from its last to its first. */
function rising(
  rows: readonly (readonly number[])[],
  factor: number,
): readonly (readonly number[])[] {
  return factor > 0 ? rows : [...rows].reverse();
}
