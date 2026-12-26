import type {
  IAutoMovieStaging,
  IAutoMovieStagingAddition,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_WORLD } from "./TRIAL_WORLD";
import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createLimbWalker } from "./createLimbWalker";
import { goalOnPlace } from "./goalOnPlace";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { spanOf } from "./spanOf";

/**
 * Three steps of the former prepareLimbFit walk. Time is in tenths so a
 * prefix and a step name one instant even at a change of support.
 */
export function stageLimbWalk(
  layout: "flat" | "marked",
  action: "walk" | "hold" | "cut" | "kick" | "plain" | "turn" | "crouch",
  order: "before" | "after" | "overlay" = "after",
): IAutoMovieStaging {
  const prefix = action === "walk" || action === "hold" || action === "cut" ? 4 : 0;
  const end = action === "hold" ? 2.9 : action === "kick" ? 2.5 : prefix === 0 ? 2 : 2.9;
  const clock = (tenths: number): number => (tenths + prefix) / 10;
  const ground = onBody("ground", "floor");
  const x = (side: string): number => side === "left" ? 2.1 : 1.9;
  const stand = (id: string, side: string, from: string, to: string, z: number): IAutoMovieStagingRelation => ({
    ...meetAt(id, spanOf(atMoment(from), atMoment(to)), offsetFrom(ground, { x: x(side), y: 0, z }), onBody("a", side + "Sole")),
    friction: 0.8,
  });
  const landings = [0.3, 0.6, 0.6];
  const steps: IAutoMovieStagingStatement[] = [momentAt("start", clock(0))];
  for (const [i, side] of ["left", "right", "left"].entries()) {
    const from: number = i === 2 ? landings[0]! : 0;
    const z: number = landings[i]!;
    const n: number = i + 1;
    steps.push(
      momentAt("off" + n, clock(i * 5 + 1)),
      momentAt("high" + n, clock(i * 5 + 3)),
      momentAt("land" + n, clock(n * 5)),
      goalOnPlace("swing" + n, atMoment("high" + n), onBody("a", side + "Foot"), { x: x(side), y: 0.14, z: (from + z) / 2 }),
    );
  }

  // At a double support the hips lie over the midpoint of both ankles.
  // The shortest drop that reaches both is fixed by the 0.8 m leg.
  const level = (name: string, left: number, right: number) => {
    const half: number = (left - right) / 2;
    const y: number = Math.sqrt(0.8 * 0.8 - half * half) - 0.8;
    return { at: atMoment(name), place: { ...TRIAL_ORIGIN, position: { x: 2, y, z: (left + right) / 2 } } };
  };
  steps.push(
    baseOf("travel", "a", spanOf(atMoment("start"), atMoment("land3")), [], {
      root: { in: TRIAL_WORLD, keys: [
        level("start", 0, 0), level("off1", 0, 0),
        level("land1", 0.3, 0), level("off2", 0.3, 0),
        level("land2", 0.3, 0.6), level("off3", 0.3, 0.6), level("land3", 0.6, 0.6),
      ] },
    }),
    stand("leftIn", "left", "start", "off1", 0),
    stand("rightIn", "right", "start", "off2", 0),
    stand("leftStep", "left", "land1", "off3", 0.3),
    stand("rightStep", "right", "land2", "land3", 0.6),
    goalOnPlace("close", atMoment("land3"), onBody("a", "leftFoot"), { x: 2.1, y: 0.1, z: 0.6 }),
  );
  const statements: IAutoMovieStagingStatement[] = [momentAt("begin", 0), momentAt("last", end)];
  if (action === "cut") statements.push(momentAt("stop", 1.2));
  const walk = { type: "group", id: "walk", statements: steps, ...(action === "cut" && { until: atMoment("stop") }) } as const;
  statements.push(walk);
  if (action === "hold")
    statements.push(stand("rightHold", "right", "walk/land3", "last", 0.6), stand("leftHold", "left", "walk/land3", "last", 0.6));
  if (action === "kick") {
    statements.push(momentAt("strike", 1.8),
      { ...goalOnPlace("kick", atMoment("strike"), onBody("a", "leftFoot"), { x: 2.1, y: 0.2, z: 0.7 }),
        approach: { from: atMoment("walk/land3") }, required: true, roots: [] },
      // The previous knee stood 0.5 m up. Its pole advances 0.3 m
      // while the foot advances 0.1 m. The pole gives way to the foot.
      { ...goalOnPlace("pole", atMoment("strike"), onBody("a", "leftLowerLeg"), { x: 2.1, y: 0.5, z: 0.9 }, 2000),
        approach: { from: atMoment("walk/land3") }, roots: [] },
    );
  }
  if (action === "turn" || action === "crouch") {
    const trunk: IAutoMovieStagingAddition = {
      type: "addition", id: action, ramp: 0, during: spanOf(atMoment("begin")),
      law: { type: "keys", curve: { keys: [{ at: atMoment("begin"), value: 0, rate: 0 }, { at: atMoment("rise"), value: 1, rate: 0 }] } },
      on: [{
        type: "frame", frame: onBody("a"), in: TRIAL_WORLD,
        ...(action === "turn" ? { turn: { x: 0, y: 20, z: 0 } } : { move: { x: 0, y: -0.05, z: 0 } }),
      }],
    };
    statements.push(momentAt("rise", 0.3));
    if (order === "overlay") statements.push({ type: "group", id: "layer", statements: [trunk] });
    else if (order === "before") steps.unshift(trunk);
    else steps.push(trunk);
  }
  return {
    ...TRIAL_SETTING, id: "three-steps", end: atMoment("last"),
    tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.001 },
    bodies: [placeGround(), placeBody("a", createLimbWalker(layout), { place: { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } } })],
    statements,
  };
}
