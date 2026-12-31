import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { limbs } from "./limbs";
import { setCase } from "./setCase";
import { stairWay } from "./stairWay";
import { walkWay } from "./walkWay";
import { wayCase } from "./wayCase";

/**
 * Walks through water, sand and a gale, up and down a flight of stairs, over single footfalls, and
 * down onto hands and knees.
 *
 * All steps and seconds are chosen. Steps are counted in the legs of whoever walks, and
 * treads in metres.
 */
export function terrainCases(): readonly IStagedCase[] {
  return [
    through("firm", { count: 5, seconds: 0.52 }),
    through("water", { count: 8, seconds: 0.72, lifts: 0.15 }),
    through("sand", { count: 8, seconds: 0.68, lifts: 0.11, leans: 0.055 }),
    // A gale from straight ahead.
    through("wind", { count: 8, seconds: 0.65, leans: 0.17, lowers: -0.075 }, () => [
      bodySeen.past("chest", onPart("a"), AXES.ahead, "goes/land4", { least: limbs.leg(0.085) }),
    ]),
    climbs("up", {}), climbs("down", { down: true }), climbs("up-step-by-step", { each: true }), climbs("up-left-first", { first: "left" }), climbs("up-rail", {}, true),
    traverses(false), traverses(true), allFours(),
  ];
}

/** Some legs ahead. What the walk goes through shows in its steps: shorter, slower, higher or with a lean. */
function through(name: string, { count, ...style }: Omit<walkWay.IWalk, "steps" | "by"> & { readonly count: number }, also: () => readonly IAutoMovieStagingStatement[] = () => []): IStagedCase {
  const steps = walkWay.along({ legs: [{ z: 4.3, steps: count }] });
  return wayCase(`terrain-medium-walk-${name}`, {
    goes: wayCase.walks({ steps, by: "leg", ...style }),
    also,
  });
}

/** Four treads, up from the floor or down from the landing, with a hand on the rail or without one. */
function climbs(name: string, way: stairWay.IClimb, railed: boolean = false): IStagedCase {
  const { down = false } = way;
  const { steps, ...pace } = stairWay.climb(way);
  return wayCase(`terrain-climb-stairs-${name}`, {
    goes: wayCase.walks({ ...pace, steps, arms: railed ? null : { swings: 0.14 } }), things: () => [stairWay.flight(down)], ...(down ? { stands: stairWay.LANDING } : {}),
    also: () => [
      ...(railed ? [...stairWay.rails("left", at(STAGE_START.id, 0.2), null), bodySeen.moved("leftPalm", "goes/land1", "goes/land4", { least: 2 * stairWay.RISER }, AXES.up)] : []),
    ],
  });
}

/** Three stated footfalls, the last of which may slide over the ground. */
function traverses(glides: boolean): IStagedCase {
  const steps: readonly walkWay.IStep[] = [{ side: "left", z: 0.43 }, { side: "right", z: 0.86 }, { side: "left", z: 1.29, lifts: glides ? 0 : 0.065 }];
  return wayCase(`terrain-traverse-${glides ? "glide" : "level"}`, {
    goes: wayCase.walks({ steps, by: "leg", seconds: 0.6, lifts: 0.065 }),
    also: () => [
      ...steps.map(({ side, z = 0 }, index) => bodySeen.moved(`${side}Sole`, "goes/begin", `goes/land${index + 1}`, { least: limbs.leg(z - 0.03), most: limbs.leg(z + 0.03) }, AXES.ahead)),
      bodySeen.past("leftSole", GROUND_TOP, AXES.up, "goes/mid3", glides ? { most: 0.02 } : { least: limbs.leg(0.045), most: limbs.leg(0.085) }),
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
    also: [bodySeen.moved(onPart("a"), "set/still", "set/stays", { most: limbs.leg(-0.32) }, AXES.up)],
  });
}
