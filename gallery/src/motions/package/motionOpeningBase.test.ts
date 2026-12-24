import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionOpeningBase } from "./motionOpeningBase";

/** An invented action on a base, under a name no package publishes. */
function invented(
  base: IAutoMovieMotionHumanPart,
  operands?: IAutoMovieMotionHumanBinding["operands"],
): IAutoMovieMotionHumanPlay {
  return {
    name: "invented",
    law: { type: "human", timing: { type: "input" }, base, parts: [], policy: { family: "swim" } },
    ...(operands === undefined ? {} : { binding: { operands } }),
  };
}

/** An entered base that needs one of the kinds given. */
function entered(base?: IAutoMovieMotionHumanBase.IEntryRequirement["base"]): IAutoMovieMotionHumanPart {
  return { type: "entered", props: base === undefined ? {} : { require: { base } } };
}

test("an action opens on the base it declares, whatever its name", (): void => {
  assert.equal(motionOpeningBase(invented(entered())), "standing");
  assert.equal(motionOpeningBase(invented(entered("airborne"))), "airborne");
  assert.equal(motionOpeningBase(invented(entered(["seated", "standing"]))), "standing");
  assert.equal(motionOpeningBase(invented(entered(["kneeling", "crouched"]))), "kneeling");
});

test("an action in water opens immersed", (): void => {
  const water: IAutoMovieMotionHumanPart = { type: "input", operation: "immersed", name: "water" };
  assert.equal(
    motionOpeningBase(invented(water, {
      water: { type: "immersed", props: { start: "start", end: "end", water: { surface: 1 } } },
    })),
    "immersed",
  );
  assert.equal(motionOpeningBase(invented(water)), "standing", "an unbound base states nothing");
});

test("a rider opens seated only where the seat and both feet share a carrier", (): void => {
  const seat: IAutoMovieMotionHumanPart = { type: "input", operation: "ride", name: "seat" };
  function rider(rightFoot: string): IAutoMovieMotionHumanPlay {
    return invented(seat, {
      seat: {
        type: "ride",
        props: {
          site: { type: "site", entity: "horse", site: "saddle" },
          posture: "astride",
          feet: {
            left: { type: "site", entity: "horse", site: "leftStirrup" },
            right: { type: "site", entity: rightFoot, site: "rightStirrup" },
          },
        },
      },
    });
  }
  assert.equal(motionOpeningBase(rider("horse")), "seated");
  assert.equal(motionOpeningBase(rider("block")), "standing");
});
