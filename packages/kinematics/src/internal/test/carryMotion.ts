import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagedPlacementFree,
} from "@automovie/interface";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { EXCAVATOR_RIG } from "./EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "./FOUR_LEGGED_RIG";
import { GROUND_RIG } from "./GROUND_RIG";
import { TWO_LEGGED_RIG } from "./TWO_LEGGED_RIG";
import { acceptStaged } from "./acceptStaged";
import { drawCurve } from "./drawCurve";

/**
 * Three seconds of four unlike bodies, written by hand along drawn curves.
 *
 * Body 0 moves freely, body 1 is held by its last link, body 2 is held by the last link
 * of body 1 from 1 to 2 s and free before and behind, and body 3 is held by body 2. Each
 * coordinate has its own times, and one in five does not move.
 *
 * @param rigs Four rigs, by body.
 */
export function carryMotion(
  seed: number = 1,
  rigs: readonly IAutoMovieRig[] = [EXCAVATOR_RIG, FOUR_LEGGED_RIG, TWO_LEGGED_RIG, GROUND_RIG],
): IAutoMovieStagedMotion {
  let state: number = seed;
  const draw = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const curves: IAutoMovieStagedCurve[] = [];
  const add = (kind: IAutoMovieStagedCurve["kind"], times: readonly number[]): number => curves.push(drawCurve(draw, kind, times)) - 1;
  const free = (start: number, end: number): IAutoMovieStagedPlacementFree => {
    const times: readonly number[] = [start, start + 0.4 * (end - start), end];
    return { type: "free", interval: { start, end }, place: add("place", times), attitude: add("attitude", times) };
  };
  const admitted: readonly IAutoMovieResolvedRig[] = rigs.map((rig) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })));
  const held = (start: number, end: number, body: number): IAutoMovieStagedBody["placements"][number] => ({
    ...free(start, end), type: "held", relation: 0, body, link: admitted[body]!.links.length - 1,
  });
  const interval: IAutoMovieMotionInterval = { start: 0, end: 3 };
  const world: IAutoMovieResolvedFrameFixed = {
    type: "fixed", body: -1, link: -1, site: -1,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const placements: readonly IAutoMovieStagedBody["placements"][] = [
    [free(0, 3)], [held(0, 3, 0)], [free(0, 1), held(1, 2, 1), free(2, 3)], [held(0, 3, 2)],
  ];
  const bodies: readonly IAutoMovieStagedBody[] = admitted.map((rig, number) => ({
    id: `body-${number}`, rig, exists: [interval], placements: placements[number]!, loose: [],
    coordinates: Int32Array.from(rig.coordinates, (_, index) =>
      index % 5 === 4 ? -1 : add("scalar", [0.05 * index, 0.05 * index + 0.6, 0.05 * index + 1.5])),
    still: Float64Array.from(rig.coordinates, () => 60 * (draw() - 0.5)),
  }));
  return {
    type: "staged-motion", staging: "carry", digest: "", interval, curves, bodies,
    orders: [{ interval, bodies: Int32Array.of(0, 1, 2, 3) }],
    relations: [{
      statement: { path: ["holds"], passes: [] }, interval: { start: 0.5, end: 2.5 },
      a: world, b: { ...world, body: 1, link: 0 }, lead: -1, point: -1, force: -1, moment: -1,
    }],
    events: [{
      second: 0.5, statement: { path: ["holds"], passes: [] }, kind: "begin", bodies: Int32Array.of(1), relation: 0,
      normal: null, point: null, impulse: null, speed: null,
    }],
    instants: [{ statement: { path: ["start"], passes: [] }, second: 0 }, { statement: { path: ["never"], passes: [] }, second: null }],
  };
}
