import type { IAutoMovieStagingInfluenceFluid, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { setCase } from "./setCase";
import { stairWay } from "./stairWay";
import { walkWay } from "./walkWay";
import { wayCase } from "./wayCase";

/**
 * Walks through water, sand and a gale, up and down a flight of stairs, over single footfalls, and
 * down onto hands and knees.
 *
 * All steps, seconds and depths are chosen. Steps are counted in the legs of whoever walks, and
 * depths and treads in metres.
 *
 * @todo Sand that gives way below a foot waits for ground that yields. Until then it is a dense
 *   and viscous layer over firm ground.
 */
export function terrainCases(): readonly IStagedCase[] {
  return [
    through("firm", { step: 0.84, seconds: 0.52 }, null),
    through("water", { step: 0.54, seconds: 0.72, lifts: 0.15 }, { surface: worldAt({ x: 0, y: 0.2, z: 0 }), bounded: true, density: 998, viscosity: 0.001, flow: STILL }),
    through("sand", { step: 0.54, seconds: 0.68, lifts: 0.11, leans: 0.055 }, { surface: worldAt({ x: 0, y: 0.05, z: 0 }), bounded: true, density: 1600, viscosity: 60, flow: STILL }),
    // A gale from straight ahead, metres a second.
    through("wind", { step: 0.54, seconds: 0.65, leans: 0.17, lowers: -0.075 }, { surface: { type: "world" }, bounded: false, density: 1.2, viscosity: 0.000018, flow: { x: 0, y: 0, z: -18 } }, () => [
      seen.past("chest", onPart("a"), seen.AHEAD, "goes/land4", { least: limbs.leg(0.085) }),
    ]),
    climbs("up", {}), climbs("down", { down: true }), climbs("up-step-by-step", { each: true }), climbs("up-left-first", { first: "left" }), climbs("up-rail", {}, true),
    traverses(false), traverses(true), allFours(),
  ];
}

type IMedium = Omit<IAutoMovieStagingInfluenceFluid, "type" | "on">;

/** Some legs ahead, the slower the more the medium resists. */
function through(name: string, { step, ...style }: Omit<walkWay.IWalk, "steps" | "by"> & { readonly step: number }, medium: IMedium | null, also: () => readonly IAutoMovieStagingStatement[] = () => []): IStagedCase {
  const steps = walkWay.along({ points: [{ z: 4.3 }], step });
  return wayCase(`terrain-medium-walk-${name}`, {
    goes: wayCase.walks({ steps, by: "leg", ...style }),
    also: () => [...(medium === null ? [] : [AutoMovieMotionForce.immerse({ id: "medium", location: here(), from: STAGE_START, lasts: null, fluid: { ...medium, on: { bodies: ["a"] } } })]), ...also()],
  });
}

/** Four treads, up from the floor or down from the landing, with a hand on the rail or without one. */
function climbs(name: string, way: stairWay.IClimb, railed: boolean = false): IStagedCase {
  const { down = false } = way;
  const { steps, ...pace } = stairWay.climb(way);
  const { side } = steps[0]!;
  return wayCase(`terrain-climb-stairs-${name}`, {
    goes: wayCase.walks({ ...pace, steps, arms: railed ? null : { swings: 0.14 } }), things: () => [stairWay.flight(down)], ...(down ? { stands: stairWay.LANDING } : {}),
    also: () => [
      // The first foot is on the first tread while the other one still stands on the floor.
      seen.moved(`${side}Sole`, "goes/begin", "goes/land1", { least: (down ? -1 : 1) * stairWay.RISER - 0.02, most: (down ? -1 : 1) * stairWay.RISER + 0.02 }, seen.UP),
      ...(railed ? [...stairWay.rails("left", at(STAGE_START.id, 0.2), null), seen.moved("leftPalm", "goes/land1", "goes/land4", { least: 2 * stairWay.RISER }, seen.UP)] : []),
    ],
  });
}

/** Three stated footfalls, the last of which may slide over the ground. */
function traverses(glides: boolean): IStagedCase {
  const steps: readonly walkWay.IStep[] = [{ side: "left", z: 0.43 }, { side: "right", z: 0.86 }, { side: "left", z: 1.29, lifts: glides ? 0 : 0.065 }];
  return wayCase(`terrain-traverse-${glides ? "glide" : "level"}`, {
    goes: wayCase.walks({ steps, by: "leg", seconds: 0.6, lifts: 0.065 }),
    also: () => [
      ...steps.map(({ side, z = 0 }, index) => seen.moved(`${side}Sole`, "goes/begin", `goes/land${index + 1}`, { least: limbs.leg(z - 0.03), most: limbs.leg(z + 0.03) }, seen.AHEAD)),
      promised("the left sole on its last way", here(), at("goes/mid3"), { type: "distance", from: onPart("ground", "top"), to: onPart("a", "leftSole"), along: seen.UP }, glides ? { most: 0.02 } : { least: limbs.leg(0.045), most: limbs.leg(0.085) }),
    ],
  });
}

/** From standing onto both hands and both knees. */
function allFours(): IStagedCase {
  const down: floorWay.IWay = floorWay.fours();
  const bearers: readonly string[] = ["leftPalm", "rightPalm", "leftKnee", "rightKnee", "leftToePads", "rightToePads"];
  return setCase("terrain-support-all-fours", {
    positions: [...down.positions, { ...floorWay.allFours(), name: "stays", arrives: 0.8 }],
    contacts: [...down.contacts, ...bearers.map((part) => down.on(part, null))], balanced: down.balanced,
    also: [seen.moved(onPart("a"), "set/still", "set/stays", { most: limbs.leg(-0.32) }, seen.UP)],
  });
}

const STILL = { x: 0, y: 0, z: 0 } as const;
