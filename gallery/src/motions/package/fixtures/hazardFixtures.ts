import {
  AutoMovieArchetypeBox, AutoMovieArchetypeFloorHazardPatch, AutoMovieArchetypePhone, AutoMovieArchetypeStairs,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import { AutoMovieMotionHumanReaction as Reaction, AutoMovieMotionHumanTerrain as Terrain } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { acting, at, fixture, inHand, loose, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/hazardFixtures.ts", line: 1, column: 1,
};

const SIDES = ["left", "right"] as const;

/** Slips, frights, puddles and occupied hands on the stairs. */
export function hazardFixtures(): readonly MotionFixture[] {
  return [...slips(), ...frights(), ...puddles(), ...stairs()];
}

function slips(): readonly MotionFixture[] {
  return SIDES.flatMap((side): readonly MotionFixture[] => {
    return [
      work({ play: act("wetFloorSlipAndRecover", { ...Reaction.WET_SLIPS.recover, slipFoot: side }),
      }),
      work({ play: act("wetFloorSlipAndRecover", { ...Reaction.WET_SLIPS.fall, slipFoot: side }),
      }),
    ];
  });
}

function frights(): readonly MotionFixture[] {
  const place = { x: 0.6, y: 0.2, z: 1.2 };
  const stimulus = { kind: "point", frame: "world", at: place } as const;
  return [
    work({ play: act("startledJumpBack", Reaction.JUMP_BACK.hop),
    }),
    work({ play: act("startledJumpBack", { ...Reaction.JUMP_BACK.step, stimulus }),
    }),
    ...(["plain", "asking"] as const).map((variant) => acting(act("confusedLookAround", Reaction.CONFUSED[variant]))),
  ];
}

function puddles(): readonly MotionFixture[] {
  const puddle = (z: number, half: number, along: number) => fixture("puddle", AutoMovieArchetypeFloorHazardPatch.create({
    ...AutoMovieArchetypeFloorHazardPatch.REFERENCE.puddle, kind: "puddle", id: "puddle", location: LOCATION,
    footprint: [{ x: -half, z: -along }, { x: half, z: -along }, { x: half, z: along }, { x: -half, z: along }],
  }), at(0, 0, z));
  const target = world(0, 0, 3.6);
  return [
    work({
      props: [puddle(1.1, 0.4, 0.25)],
      play: act("avoidPuddleOrDebris", { ...Terrain.LEAP_OVER, hazard: "puddle", to: target, span: 0.5 }),
    }),
    ...(["sidestepLeft", "sidestepRight"] as const).map((strategy) => work({
      props: [puddle(1.8, 0.3, 0.3)],
      play: act("avoidPuddleOrDebris", { strategy, hazard: "puddle", gap: 0.1, width: 0.6, route: { target }, carriage: Terrain.SIDESTEP }),
    })),
  ];
}

function stairs(): readonly MotionFixture[] {
  const flight = fixture("stairs", AutoMovieArchetypeStairs.create({
    location: LOCATION, id: "stairs", steps: 4, tread: 0.28, riser: 0.17, mass: 40, rail: "both", occupancy: "under50",
  }, 1), at(0, 0, 0.2));
  const climb = {
    count: 4, riser: 0.17, tread: 0.28, direction: "up", on: "stairs",
    steps: { period: 0.85, swing: 0.6, settle: 0.5, clearance: 0.03, edge: 0.02 },
  } as const;
  return [
    work({
      props: [flight],
      play: act("stairsWithHandrailOrLoad", {
        stairs: climb, coupling: { kind: "handrail", rail: { hand: "left", point: "leftRail" }, carriage: Terrain.STAIR_BEARINGS.handrail },
      }),
    }),
    work({
      props: [flight, loose("box", AutoMovieArchetypeBox.create({
        location: LOCATION, id: "box", width: 0.34, height: 0.28, depth: 0.28, mass: 6, sideHandles: true,
      }), at(0, 1, 0.45))],
      before: SIDES.map((side) => act("pickUp", {
        prop: "box", handle: side, hand: side, lift: 0, reach: 0.4,
      })),
      play: act("stairsWithHandrailOrLoad", {
        stairs: climb,
        coupling: {
          kind: "carriedBox", performer: "a", prop: "box", leftSite: "left", rightSite: "right", at: Terrain.BOX_PLACE,
          carriage: Terrain.STAIR_BEARINGS.boxUp,
        },
      }),
    }),
    work({
      props: [flight, inHand("phone", AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" }), "right", "grip")],
      play: act("stairsWithHandrailOrLoad", {
        stairs: climb,
        coupling: {
          kind: "holdingPhone", prop: "phone", side: "right", at: Terrain.PHONE_PLACE, carriage: Terrain.STAIR_BEARINGS.phone,
          looks: Terrain.STAIR_LOOKS, tread: { type: "site", entity: "stairs", site: "step3" },
        },
      }),
    }),
  ];
}
