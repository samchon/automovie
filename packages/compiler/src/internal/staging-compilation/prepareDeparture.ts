import {
  AutoMovieGeometryDenseLinearAlgebraOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsWaySearch } from "@automovie/physics";

import type { IDeparting } from "./IDeparting";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { findPieces } from "./findPieces";
import { findingsOf } from "./findingsOf";
import { holderLink } from "./holderLink";
import { readPose } from "./readPose";
import { roomFollowers } from "./roomFollowers";

const { inverse, prepareCompose, prepareDirection, prepareLocalPoint, preparePoint } = AutoMovieGeometryRigidTransform;

/** Degrees of one radian. */
const DEGREES: number = AutoMovieGeometryMath.degrees(1);

/**
 * Bind how all links stand when some freedoms of one body leave their way by so much.
 *
 * What the body carries goes with the link that holds it, and what follows a coordinate takes its value
 * from there. Links that are held elsewhere are led back by the joints between them and the root. Where
 * these do not reach, there is no pose. Everything else is as the movement has it.
 *
 * The freedoms are the coordinates, each in radians or metres, and then the three shifts of the root.
 *
 * @param first Number of the first link of each body among all links.
 */
export function prepareDeparture(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, coordinates, follow, holder, root, tied }: IDeparting,
  first: Int32Array,
): IDeparture {
  const { rig } = staging.bodies[body]!;
  const { angle, distance } = staging.staging.tolerance;
  const count: number = coordinates.length + (root ? 3 : 0);
  const size: number = 7 *
    staging.bodies.reduce((sum, one) => sum + one.rig.links.length, 0);
  const findings: IPasses.IFinding[] = [];
  const bases: Map<number, IBase | null> = new Map();
  const followers: ReturnType<typeof roomFollowers> = roomFollowers(rig);
  const scales: readonly number[] = rig.coordinates.map(
    ({ unit }) => (unit === "deg" ? DEGREES : 1),
  );
  let beside: { readonly second: number; readonly departures: Float64Array; readonly places: readonly (Float64Array | null)[] } | null = null;

  return { findings, pose, lean, room };

  function pose(
    second: number,
    departures: Float64Array,
    out: Float64Array,
  ): boolean {
    const base: IBase | null = baseAt(second);
    const own: IAutoMovieResolvedPose.IBody | undefined = base?.pose.bodies.find(
      (one) => one.body === body,
    );
    if (base === null || own === undefined) return false;
    out.set(base.places);
    if (departures.every((one) => one === 0)) return true;
    const values: Float64Array = own.values.slice();
    coordinates.forEach(
      (coordinate, at) => (values[coordinate]! += departures[at]! * scales[coordinate]!),
    );
    lead(values);
    const [x, y, z]: Float64Array = departures.subarray(
      coordinates.length,
    ) as unknown as Float64Array & [number, number, number];
    const position: IAutoMovieVector3 = root
      ? AutoMovieGeometryVector3.add(
          own.root.position,
          prepareDirection(axesAt(base))({ x: x!, y: y!, z: z! }),
        )
      : own.root.position;
    const moved: IAutoMovieResolvedPose.IBody = {
      ...own,
      root: { ...own.root, position },
      values,
    };
    const frames: Float64Array | null = tied.length === 0
      ? sweep(rig, moved)
      : leadBack(moved, base.places);
    if (frames === null) return false;
    out.set(frames, 7 * first[body]!);
    carry(second, base, out);
    return true;
  }

  function lean(
    second: number,
    departures: Float64Array,
    link: number,
    point: IAutoMovieVector3,
    out: Float64Array,
  ): void {
    if (
      beside === null ||
      beside.second !== second ||
      beside.departures.some((
      one,
      at,
    ) => one !== departures[at])
    )
      beside = {
        second,
        departures: departures.slice(),
        // The last one is the pose itself.
        places: Array.from({ length: count + 1 }, (_, at) => {
          const stepped: Float64Array = departures.slice();
          if (at < count) stepped[at]! += STEP;
          const places: Float64Array = new Float64Array(size);
          return pose(second, stepped, places) ? places : null;
        }),
      };
    const here: Float64Array | null = beside.places[count]!;
    const within: IAutoMovieVector3 | null = here &&
      prepareLocalPoint(frameOf(here, link))(point);
    for (let at: number = 0; at < count; ++at) {
      const there: Float64Array | null = beside.places[at]!;
      // A freedom whose next step has no pose moves nothing.
      const next: IAutoMovieVector3 = there === null || within === null
        ? point
        : preparePoint(frameOf(there, link))(within);
      out.set(
        [
          (next.x - point.x) / STEP,
          (next.y - point.y) / STEP,
          (next.z - point.z) / STEP,
        ],
        3 * at,
      );
    }
  }

  function room(second: number, out: Float64Array): void {
    out.fill(0);
    const values: Float64Array | undefined = baseAt(second)?.pose.bodies.find(
      (one) => one.body === body,
    )?.values;
    if (values !== undefined)
      coordinates.forEach((coordinate, at) => {
        const { least, most } = AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values);
        out[2 * at] = (least - values[coordinate]!) / scales[coordinate]!;
        out[2 * at + 1] = (most - values[coordinate]!) / scales[coordinate]!;
      });
    for (let at: number = coordinates.length; at < count; ++at)
      out.set([-Infinity, Infinity], 2 * at);
  }

  function baseAt(second: number): IBase | null {
    const known: IBase | null | undefined = bases.get(second);
    if (known !== undefined) return known;
    const read: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: staging.bodies.keys(),
      second,
      side: "right",
    });
    let base: IBase | null = null;
    if (read.success) {
      const places: Float64Array = new Float64Array(size);
      for (let at: number = 6; at < size; at += 7) places[at] = 1;
      for (const one of read.value.bodies) {
        const frames: Float64Array | null = sweep(
          staging.bodies[one.body]!.rig,
          one,
        );
        if (frames !== null) places.set(frames, 7 * first[one.body]!);
      }
      base = { pose: read.value, places };
    } else findings.push(...findingsOf(read));
    bases.set(second, base);
    return base;
  }

  function sweep(
    own: IAutoMovieResolvedRig,
    at: IAutoMovieResolvedPose.IBody,
  ): Float64Array | null {
    return passes.sweepTree({ rig: own, pose: at, want: {} }).value?.frames ??
      null;
  }

  /** The frame in whose axes the place of the root is written. */
  function axesAt({ places }: IBase): IAutoMovieRigidTransform {
    const link: ReturnType<typeof holderLink> = holder === -1
      ? null
      : holderLink(staging, body, holder);
    return link === null || link.body === -1
      ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
      : frameOf(places, first[link.body]! + link.link);
  }

  /** Give each follower its value. One may lead the next, so they are read until none changes. */
  function lead(values: Float64Array): void {
    for (let pass: number = 0; pass < followers.size; ++pass) {
      let isChanged: boolean = false;
      for (const [coupling, follower] of followers) {
        const { value } = AutoMovieGeometryRigRoomOperations.followerOf(
          rig,
          coupling,
          follower,
          values,
        )!;
        isChanged ||= values[follower] !== value;
        values[follower] = value;
      }
      if (!isChanged) return;
    }
  }

  /** Lead the held links to where the movement has them, by damped least squares over their joints. */
  function leadBack(
    moved: IAutoMovieResolvedPose.IBody,
    places: Float64Array,
  ): Float64Array | null {
    const { values } = moved;
    const width: number = 6 + rig.coordinates.length;
    for (let step: number = 0;; ++step) {
      const swept = passes.sweepTree({
        rig,
        pose: moved,
        want: { derivatives: Int32Array.from(tied) },
      }).value;
      if (swept === null) return null;
      const missing: readonly number[] = tied.flatMap((link) =>
        between(
          frameOf(swept.frames, link),
          frameOf(places, first[body]! + link),
        ),
      );
      const isBack = (metres: number, radians: number): boolean => missing.every(
        (one, row) => Math.abs(one) <= (row % 6 < 3 ? metres : radians),
      );
      if (isBack(REST, REST)) return swept.frames;
      if (step === STEPS)
        return isBack(distance, angle / DEGREES) ? swept.frames : null;
      // Radians and metres in the rows and in the columns.
      const rows: readonly (readonly number[])[] = missing.map((_, row) => {
        const matrix: Float64Array = swept.derivatives![Math.floor(row / 6)]!;
        return follow.map(
          (coordinate) => (matrix[(row % 6) * width + 6 + coordinate]! * scales[coordinate]!) / (row % 6 < 3 ? 1 : DEGREES),
        );
      });
      const solve = AutoMovieGeometryDenseLinearAlgebraOperations.prepareDenseCholesky(
        rows.map((one) =>
          rows.map((other) =>
            one.reduce((sum, value, at) => sum + value * other[at]!, 0),
          ),
        ),
        DAMPING,
      );
      if (solve === null) return null;
      const weights: readonly number[] = solve(missing);
      follow.forEach((coordinate, at) => {
        const value: number = values[coordinate]!;
        const { least, most } = AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values);
        const next: number = value + scales[coordinate]! * rows.reduce((
          sum,
          row,
          number,
        ) => sum + row[at]! * weights[number]!, 0);
        // One that the movement itself has beyond its range is not mended here.
        values[coordinate] = Math.min(Math.max(next, Math.min(least, value)), Math.max(most, value));
      });
      lead(values);
    }
  }

  /** Let everything that hangs on the moved body go with the link that holds it. */
  function carry(second: number, { places }: IBase, out: Float64Array): void {
    const done: Set<number> = new Set([body]);
    for (let isGrown: boolean = true; isGrown; ) {
      isGrown = false;
      for (const other of staging.bodies.keys()) {
        const own: IAutoMovieResolvedPieces | null = done.has(other)
          ? null
          : findPieces(pieces, other, second, "right");
        const link: ReturnType<typeof holderLink> = own === null || own.holder === -1
          ? null
          : holderLink(staging, other, own.holder);
        if (link === null || !done.has(link.body)) continue;
        const at: number = first[link.body]! + link.link;
        const shift = prepareCompose(
          prepareCompose(frameOf(out, at))(inverse(frameOf(places, at))),
        );
        for (const number of staging.bodies[other]!.rig.links.keys()) {
          const { position, rotation }: IAutoMovieRigidTransform = shift(
            frameOf(places, first[other]! + number),
          );
          out.set(
            [
              position.x,
              position.y,
              position.z,
              rotation.x,
              rotation.y,
              rotation.z,
              rotation.w,
            ],
            7 * (first[other]! + number),
          );
        }
        done.add(other);
        isGrown = true;
      }
    }
  }
}

/** Radians or metres by which a slope is read. */
const STEP: number = 1e-4;

/** Steps in which held links are led back at most. */
const STEPS: number = 12;

/** Radians or metres below which a held link counts as back. It is far below what a slope is read by. */
const REST: number = 1e-9;

/** Damping of these steps, squared metres, so that a limb that is stretched out takes a finite one. */
const DAMPING: number = 1e-8;

/** All bodies at a second as the movement has them. */
interface IBase {
  readonly pose: IAutoMovieResolvedPose;

  /** Seven numbers for each link of each body. */
  readonly places: Float64Array;
}

/** What a search of a way asks of a body. */
interface IDeparture extends Pick<
  AutoMoviePhysicsWaySearch.IProps,
  "pose" | "lean" | "room"
> {
  /** What stood against reading the movement. The list grows while the search asks. */
  readonly findings: readonly IPasses.IFinding[];
}

function frameOf(places: Float64Array, link: number): IAutoMovieRigidTransform {
  const at: number = 7 * link;
  return {
    position: { x: places[at]!, y: places[at + 1]!, z: places[at + 2]! },
    rotation: {
      x: places[at + 3]!,
      y: places[at + 4]!,
      z: places[at + 5]!,
      w: places[at + 6]!,
    },
  };
}

/** Shift in metres and turn in radians that lead one frame to another one. The turn is that of small angles, so it ends exactly. */
function between(
  from: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
): readonly number[] {
  const { rotation } = prepareCompose(to)(inverse(from));
  const twice: number = rotation.w < 0 ? -2 : 2;
  return [
    to.position.x - from.position.x,
    to.position.y - from.position.y,
    to.position.z - from.position.z,
    twice * rotation.x,
    twice * rotation.y,
    twice * rotation.z,
  ];
}
