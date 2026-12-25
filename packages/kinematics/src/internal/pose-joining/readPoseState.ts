import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseHolder } from "./IPoseHolder";
import type { IPoseState } from "./IPoseState";
import { findPieces } from "./findPieces";
import { localizeRoot } from "./localizeRoot";
import { subtractAttitude } from "./subtractAttitude";
import { tellJoin } from "./tellJoin";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const WORLD_FRAME: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
const WORLD_VELOCITY: Float64Array = new Float64Array(6);

/**
 * The unknown numbers of one body in a solved pose, less those of the base at that
 * second and side.
 *
 * @param held The statement in whose frame the root is stated, -1 for the world, and the
 *   link that has this frame.
 * @returns `null` when the pose does not tell where the body is. Then the curves go from the
 *   pose before to the one behind.
 */
export function readPoseState(
  { staging, base }: AutoMovieKinematicsPoseJoining.IProps,
  unknown: IAutoMovieResolvedPart.IUnknown,
  held: { readonly relation: number; readonly link: IPoseHolder | null },
  pose: IAutoMovieResolvedPose,
  second: number,
  side: AutoMovieCompilerSide,
  told: StagedFinding[],
): IPoseState | null {
  const id: string = staging.bodies[unknown.body]!.id;
  const body = pose.bodies.find((one) => one.body === unknown.body);
  if (!body) {
    told.push(tellJoin({
      kind: "missing",
      value: second,
      expected: `The pose of ${id} at ${second} s`,
      reason: `The solved pose at ${second} s does not hold ${id}, so ${id} passes it without a knot.`,
      fix: "Solve this moment for every body that gets curves.",
    }, unknown.body));
    return null;
  }
  if (!body.rates || (unknown.root && !body.velocity))
    told.push(tellJoin({
      kind: "missing",
      value: second,
      expected: `The rates of ${id} at ${second} s`,
      reason: `The solved pose of ${id} at ${second} s has no rates, and two values alone do not tell how the way bends between them. It rests there for an instant.`,
      fix: "Solve this moment with its rates.",
    }, unknown.body, "warning"));

  const ahead: number = unknown.root ? 7 : 0;
  const width: number = ahead + unknown.coordinates.length;
  const state: IPoseState = {
    values: new Float64Array(width),
    rates: new Float64Array(width),
  };
  unknown.coordinates.forEach((coordinate, index) => {
    state.values[ahead + index] = body.values[coordinate]!;
    state.rates[ahead + index] = body.rates?.[coordinate] ?? 0;
  });

  if (unknown.root) {
    let frame: Float64Array = WORLD_FRAME;
    let velocity: Float64Array = WORLD_VELOCITY;
    if (held.link) {
      const { body: number, link } = held.link;
      const carrier = pose.bodies.find((one) => one.body === number);
      const swept: AutoMovieKinematicsTreeSweep.ISweep | null = carrier
        ? takeStaged(
            AutoMovieKinematicsTreeSweep.sweep({
              rig: staging.bodies[number]!.rig,
              pose: carrier,
              want: { links: Int32Array.of(link), velocities: true },
            }),
            told,
          )
        : null;
      if (!swept) {
        const name: string = staging.bodies[number]!.id;
        told.push(tellJoin({
          kind: "missing",
          value: second,
          expected: `The pose of ${name} at ${second} s`,
          reason: `The root of ${id} is stated in a link of ${name}, and the solved pose at ${second} s does not tell where that is. ${id} passes it without a knot.`,
          fix: "Hand on the pose of the holder with that of the held body.",
        }, number));
        return null;
      }
      frame = swept.frames.subarray(7 * link, 7 * link + 7);
      velocity = swept.velocities!.subarray(6 * link, 6 * link + 6);
    }
    localizeRoot(
      body.root,
      body.velocity ?? { linear: NONE, angular: NONE },
      frame,
      velocity,
      state,
    );
  }
  if (!base) return state;

  const under: IAutoMovieResolvedPieces | null = findPieces(
    base,
    unknown.body,
    second,
    side,
  );
  if (!under) {
    told.push(tellJoin({
      kind: "missing",
      value: second,
      expected: `A movement of ${id} below the correction at ${second} s`,
      reason: `Nothing says how ${id} moves below the correction at ${second} s, so the solved pose is the whole movement there.`,
      fix: "Hand on the curves of this body, or join without a base.",
    }, unknown.body));
    return state;
  }

  const below: IPoseState = {
    values: new Float64Array(width),
    rates: new Float64Array(width),
  };
  const read = (curve: IAutoMovieStagedCurve, offset: number): void =>
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      below.values,
      below.rates,
      offset,
    );
  const apart: boolean = unknown.root && under.holder !== held.relation;
  if (apart)
    told.push(tellJoin({
      kind: "conflict",
      value: second,
      expected: `A movement of the root of ${id} at ${second} s that is stated in the same frame as its correction`,
      reason: `The root of ${id} is stated in another frame below than in the correction, so their difference has no meaning. The root keeps its movement there.`,
      fix: "Correct each time with one holder by itself.",
    }, unknown.body));
  else if (unknown.root) {
    if (under.place) read(under.place, 0);
    if (under.attitude) {
      read(under.attitude, 3);
      subtractAttitude(state, below);
    }
  }
  unknown.coordinates.forEach((coordinate, index) => {
    const curve: IAutoMovieStagedCurve | null = under.coordinates[coordinate]!;
    if (curve) read(curve, ahead + index);
    else below.values[ahead + index] = under.still[coordinate]!;
  });
  for (let c: number = 0; c < width; ++c) {
    if (unknown.root && c >= 3 && c < 7) continue;
    state.values[c] = state.values[c]! - below.values[c]!;
    state.rates[c] = state.rates[c]! - below.rates[c]!;
  }
  if (apart) {
    state.values.fill(0, 0, 7);
    state.rates.fill(0, 0, 7);
  }
  return state;
}
