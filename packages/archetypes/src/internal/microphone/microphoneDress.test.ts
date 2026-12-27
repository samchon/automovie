import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";
import { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";
import { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Options = Parameters<Parameters<typeof assertDetailNear>[0]>[0];
const { REFERENCE, create } = AutoMovieArchetypeMicrophone;

const greatest = (points: readonly IAutoMovieVector3[], of: (point: IAutoMovieVector3) => number): number =>
  points.reduce((most, point) => Math.max(most, of(point)), -Infinity);

describe("microphones and decks in high detail", (): void => {
  test("puts a band round the wire ball of a handheld microphone at either end of its sizes", (): void => {
    for (const [length, head, tail] of [[0.15, 0.045, 0.02], [0.2, 0.055, 0.04]] as const) {
      const points = assertDetailNear(
        (options: Options) => create({
          ...REFERENCE.handheld, kind: "handheld", size: "specimen", length, head, tail, mass: 0.3, ...options,
        }),
        ["grille", "handle"], 0.004,
      );
      const off = ({ y, z }: IAutoMovieVector3): number => Math.hypot(y - head / 2, z);
      // The tail is the width at the plug.
      const plug = points("handle").filter(({ x }) => x < 0.02 * length);
      assert.ok(Math.abs(greatest(plug, off) - tail / 2) <= 1e-9);
      assert.ok(Math.abs(greatest(points("grille"), ({ x }) => x) - length) <= 1e-9);
    }
  });

  test("stands both floor stands on their own feet under the same clutch", (): void => {
    const shared = ["lower-tube", "heightClutch", "upper-tube", "clip"];
    assertDetailNear(
      (options: Options) => create({ ...REFERENCE.boomStand, kind: "boomStand", ...options } as AutoMovieArchetypeMicrophone.IParams, 1),
      ["leg", "boom", "tiltKnob", ...shared], 0.006, [{ height: [0.1], heightClutch: [90] }],
      // The cradle narrows to the stem that carries it.
      { clip: ({ x, y, z }) => [-1, 1].flatMap((side) => [-z, z].flatMap((face) =>
        ([[0.25, -1], [1, -0.2], [1, 1]] as const).map(([wide, high]) => [side * wide * x, high * y, face] as const))) },
    );
    const base = assertDetailNear(
      (options: Options) => create({ ...REFERENCE.straightStand, kind: "straightStand", ...options } as AutoMovieArchetypeMicrophone.IParams, 1),
      ["base", ...shared], 0.03,
    )("base");
    const { baseHeight } = REFERENCE.straightStand;
    // The disc sinks from its boss to its rim.
    const rim = base.filter(({ x, z }) => Math.hypot(x, z) > 0.1);
    assert.ok(greatest(rim, ({ y }) => y) < 0.8 * baseHeight!);
  });

  test("grooves a lapel and a desk microphone in their own proportions", (): void => {
    assertDetailNear(
      (options: Options) => create({ ...REFERENCE.lavalier, kind: "lavalier", ...options } as AutoMovieArchetypeMicrophone.IParams),
      // The rounded corner of a jaw lies that far within the corner of its block.
      ["capsule", "mount", "clipSpring", "jawFront"], 0.002,
    );
    assertDetailNear(
      (options: Options) => create({ ...REFERENCE.deskStand, kind: "deskStand", ...options } as AutoMovieArchetypeMicrophone.IParams),
      ["rubber", "capsule", "grille", "muteButton", "base"], 0.004,
    );
  });

  test("shows the two bars and the coils of a desk arm, whatever its reach", (): void => {
    const { REFERENCE: arm } = AutoMovieArchetypeDeskBoomMic;
    for (const lowerReach of [0.05, 0.3]) {
      const points = assertDetailNear(
        (options: Options) => AutoMovieArchetypeDeskBoomMic.create({ ...arm, lowerReach, ...options }),
        [
          "post", "lowerArm", "upperArm", "microphone", "popFilter", "popArm", "topJaw", "bottomJaw", "spine",
          "lowerSpringLeft", "lowerSpringRight", "upperSpringLeft", "upperSpringRight",
        ],
        // The rounded ends of the microphone lie that far within the edges of its cylinder.
        0.012, [{ lowerPitch: [20] }],
      );
      // Between its knuckles the arm is as wide as one bar.
      const half: number = arm.lowerRise / 2 + arm.jawThickness + arm.postHeight;
      const middle = points("lowerArm").filter(({ y }) => Math.abs(y - half) < arm.lowerRise / 2 - arm.armDiameter);
      assert.ok(middle.every(({ x }) => Math.abs(x) <= 0.18 * arm.armDiameter + 1e-9));
    }
  });

  test("ridges the caps and flutes the knobs of a deck", (): void => {
    const { REFERENCE: deck } = AutoMovieArchetypeDjDeck;
    const make = (options: Options) => AutoMovieArchetypeDjDeck.create({ ...deck, ...options });
    const parts = make({ detail: "high" }).drawings!.map(({ part }) => part as string);
    assert.equal(parts.length, 4 + 2 * 3 + 6 * 2 + 1 + 3 + 2);
    const points = assertDetailNear(make, parts, 0.004, [{ crossfader: [0.01] }]);
    const cap = points("crossfaderCap");
    const top: number = greatest(cap, ({ y }) => y);
    // The mark stands on a ridge narrower than the hollows on either side of it.
    const { cap: size } = AutoMovieArchetypeDjDeck.BUILD;
    const ridge = cap.filter(({ y }) => y > top - 1e-9);
    assert.ok(greatest(ridge, ({ x }) => Math.abs(x)) <= 0.21 * size.length * deck.buttonSize / 2 + 1e-9);
  });
});
