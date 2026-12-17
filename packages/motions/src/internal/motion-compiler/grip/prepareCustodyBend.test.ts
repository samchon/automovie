import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieArchetypeVaultingPole } from "@automovie/archetypes";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { prepareHumanPostureLinkFrame } from "../../reference-frames/prepareHumanPostureLinkFrame";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";
import { prepareCustodyBend } from "./prepareCustodyBend";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("prepareCustodyBend", () => {
  let model: ReturnType<typeof createPole>;
  let hand: IAutoMovieRigidTransform;
  let straight: number;
  let act: (share: (t: number) => number) => IAutoMovieMotionHumanActionContext;

  beforeAll(async () => {
    const body = await humanFixtureBody("m-average");
    model = createPole();
    const grip: IAutoMovieVector3 = site(model.affordances, "topGrip");
    straight = AutoMovieCoreVector3.distance(
      grip,
      site(model.affordances, "tip"),
    );
    const socket: IAutoMovieVector3 = prepareOffset(body, "right", "grip")().point;
    const wrist: IAutoMovieRigidTransform = prepareHumanPostureLinkFrame(
      body,
      "rightHand",
    )(motionActionContext(body, {}).entry.posture);
    hand = {
      position: AutoMovieCoreRigidTransform.preparePoint(wrist)(socket),
      rotation: wrist.rotation,
    };
    act = (share) =>
      motionActionContext(body, {}, {
        props: [model, boxOf(share)],
        holds: { right: "pole" },
        carried: {
          right: {
            position: AutoMovieCoreVector3.subtract(socket, grip),
            rotation: IDENTITY,
          },
        },
      });
  });

  test("keeps the tip on a moving plant while the pole runs through the hand", () => {
    const share = (t: number): number => 1 - 0.1 * t;
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(
      bend(act(share)),
    );
    const hinges: readonly IAutoMovieAffordance[] = (
      model.affordances ?? []
    ).filter(({ kind }) => kind === "hinge");
    assert.ok(hinges.length > 1);
    assert.deepEqual(
      part.drives.map(({ articulation }) => articulation).sort(),
      hinges.map(({ id }) => id).sort(),
    );
    const contact = part.contacts[0]!;
    assert.deepEqual(contact.inHand!(0, hand), {
      position: { x: 0, y: 0, z: 0 },
      rotation: IDENTITY,
    });
    for (const t of [1, 1.3, 1.77, 2.4, 3]) {
      const travel: Record<string, number> = Object.fromEntries(
        part.drives.map(({ articulation, travel }) => [
          articulation,
          readTravel(travel, t),
        ]),
      );
      const tip: IAutoMovieVector3 = site(
        posed(model, travel),
        "tip",
      );
      const pole: IAutoMovieRigidTransform =
        AutoMovieCoreRigidTransform.prepareCompose(hand)(
          AutoMovieCoreRigidTransform.prepareCompose(
            contact.inHand!(t / 4, hand),
          )({
            position: AutoMovieCoreVector3.scale(
              site(model.affordances, "topGrip"),
              -1,
            ),
            rotation: IDENTITY,
          }),
        );
      const place = AutoMovieCoreRigidTransform.preparePoint(pole);
      assert.ok(
        AutoMovieCoreVector3.distance(place(tip), planted(share, t)) <=
          AutoMovieCoreFilmTolerance.SITE,
        `the tip leaves its plant at ${t} s`,
      );
      assert.ok(
        AutoMovieCoreVector3.distance(
          place(site(model.affordances, "topGrip")),
          hand.position,
        ) <= AutoMovieCoreFilmTolerance.SITE,
        `the grip leaves the hand at ${t} s`,
      );
      for (const { id, travel: most } of hinges)
        assert.ok(Math.abs(travel[id]!) <= most! + 1e-9);
    }
  });

  test("refuses a plant the pole cannot span and an empty window", () => {
    for (const share of [1.05, 0.1]) {
      const { kind, axis, feasible } = readMotionFinding(
        bend(act((): number => share)),
      );
      assert.deepEqual([kind, axis], ["reach", "vault.props.plant"]);
      assert.ok(
        feasible?.kind === "range" &&
          Math.abs(feasible.maximum! - straight) < 1e-9,
      );
    }
    const { kind, axis } = readMotionFinding(
      bend(act((): number => 1), ["straighten", "plant"]),
    );
    assert.deepEqual([kind, axis], ["parameter", "vault.props.end"]);
  });

  /** The plant below the hand, at a share of the straight pole. */
  function planted(share: (t: number) => number, t: number): IAutoMovieVector3 {
    const angle: number = 0.3;
    return AutoMovieCoreVector3.addScaled(
      hand.position,
      { x: 0, y: -Math.cos(angle), z: Math.sin(angle) },
      share(Math.min(2, Math.max(0, t - 1))) * straight,
    );
  }

  /** A box whose origin is the plant. */
  function boxOf(share: (t: number) => number): IAutoMovieMotionHumanProp {
    const frame = (t: number): IAutoMovieRigidTransform => ({
      position: planted(share, t),
      rotation: IDENTITY,
    });
    return {
      subject: "box",
      frame: frame(0),
      points: {},
      affordances: [
        {
          id: "pit",
          kind: "socket",
          extent: null,
          frame: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: IDENTITY,
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
      motion: { bind: () => frame } as unknown as IAutoMovieMotionHumanProp["motion"],
    };
  }
});

/** Bend between seconds one and three of a clock of four. */
function bend(
  context: IAutoMovieMotionHumanActionContext,
  [start, end]: readonly ["plant" | "straighten", "plant" | "straighten"] = [
    "plant",
    "straighten",
  ],
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const phases = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "run", length: 1, fixed: true, event: false },
        { name: "plant", length: 2, fixed: true, event: false },
        { name: "straighten", length: 1, fixed: true, event: false },
      ],
    }),
  );
  return prepareCustodyBend(
    context,
    phases,
    {
      prop: "pole",
      plant: { type: "site", entity: "box", site: "pit" },
      side: "right",
      start,
      end,
    },
    "vault",
  );
}

/** The stock ten-foot pole with its own joints. */
function createPole(): IAutoMovieMotionHumanProp {
  const model = requireArchetypeFixture(
    AutoMovieArchetypeVaultingPole.create({ series: "305" }),
  );
  return {
    ...AutoMovieMotionHumanObject.prop("pole", model, {
      position: { x: 0, y: 0, z: 0 },
    }),
    articulate: (state) => {
      const result = model.articulate(state);
      if (!result.success) return result;
      return {
        success: true,
        value: { affordances: result.value.affordances ?? [] },
      };
    },
  };
}

/** The pole's sites at hinge travels. */
function posed(
  pole: IAutoMovieMotionHumanProp,
  state: Readonly<Record<string, number>>,
): readonly IAutoMovieAffordance[] {
  const result = pole.articulate!(state);
  assert.ok("success" in result && result.success);
  return result.value.affordances;
}

/** A site's place. */
function site(
  affordances: readonly IAutoMovieAffordance[] | undefined,
  id: string,
): IAutoMovieVector3 {
  return affordances!.find((one) => one.id === id)!.frame.translation;
}

/** A hinge's travel at a second of its piecewise-linear curve. */
function readTravel(
  { times, coefficients }: { times: readonly number[]; coefficients: readonly number[] },
  t: number,
): number {
  let i: number = 0;
  while (i + 2 < times.length && times[i + 1]! <= t) ++i;
  return coefficients[2 * i]! + (t - times[i]!) * coefficients[2 * i + 1]!;
}
