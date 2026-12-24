import type { IAutoMovieRig, IAutoMovieRigMaterial, IAutoMovieStaging, IAutoMovieStagingRelation, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IPasses } from "./IPasses";
import { bearingWeights } from "./bearingWeights";
import { holdSunk } from "./holdSunk";
import { layBase } from "./layBase";
import { sinkContacts } from "./sinkContacts";

/** The first statement of a case, and the bodies of the drive. */
const FIRST: number = 4;
/** A crate of 2 kg stands on a patch of 0.2 m by 0.2 m. */
const WEIGHT: number = 2 * 9.80665;
const AREA: number = 0.04;

/** Matter that a face of the same area was pressed into by 20 mm under the weight of 4 kg. */
const SOFT: IAutoMovieRigMaterial.IPressed = { area: AREA, rows: [{ force: 2 * WEIGHT, depth: 0.02 }], greatest: 0.05 };

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The crate stands on the cart, whose deck is soft. */
function drive(rest: Partial<IAutoMovieStagingRelation> = {}, change: (rig: IAutoMovieRig) => IAutoMovieRig = (rig) => rig): IAutoMovieStaging {
  const stage: IAutoMovieStaging = createDrive([
    { ...meetAt("stands", spanOf(atMoment("begin"), atMoment("end")), onBody("cart", "top"), onBody("crate", "under")), ...rest },
  ]);
  return {
    ...stage,
    bodies: stage.bodies.map((body) => {
      assert.ok(body.rig.type === "rig");
      if (body.id !== "cart") return { ...body, rig: change(body.rig) };
      const rig: IAutoMovieRig = { ...body.rig, materials: [{ id: "surface", friction: 0.6, pressed: SOFT }] };
      return { ...body, rig: change(rig) };
    }),
  };
}

/** How deep the crate goes in, and what is told. */
const sink = (staging: IAutoMovieStaging) =>
  withTimed(staging, (timed) => {
    const told: IPasses.IFinding[] = [];
    const heard = { ...timed, passes: { ...timed.passes, tell: (finding: IPasses.IFinding) => told.push(finding) } };
    const sunk = sinkContacts(heard, valueOf(layBase(timed)).pieces, new Map());
    const { statement } = holdSunk(timed, sunk).staging.statements[FIRST]!;
    assert.ok(statement.type === "relation");
    return { depths: [...sunk.values()], told: told.map(({ kind }) => kind), y: statement.hold?.y };
  });

describe("A contact with matter that gives way", (): void => {
  const exact: number = 1e-9;
  test("goes in as deep as the rows say under the weight on it, and is held there", (): void => {
    const { depths, told, y } = sink(drive());
    near(depths[0]!, 0.01, exact, "half the load of the row");
    assert.deepEqual([depths.length, told], [1, []]);
    assert.ok(y?.type === "held" && typeof y.value === "number");
    near(y.value, -0.01, exact, "the crate below the deck");
  });

  test("goes in by a stated force, and not at all where the author holds the normal", (): void => {
    near(sink(drive({ load: { type: "force", normal: 2 * WEIGHT } })).depths[0]!, 0.02, exact, "the load of the row");
    assert.deepEqual(sink(drive({ hold: { y: { type: "held", value: 0 } } })).depths, []);
  });

  test("a ball goes in until its cap bears the load", (): void => {
    // The rows run evenly, so the pressure is 2 W / A over 20 mm. A cap of depth d shows pi d (2 r - d).
    const radius: number = 0.1;
    const ball = drive({}, (rig) => ({
      ...rig,
      links: rig.links.map((link) => (rig.id === "crate" ? { ...link, solids: [{ kind: "sphere" as const, id: "ball", material: "surface", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }] } : link)),
      sites: (rig.sites ?? []).map((site) => (rig.id === "crate" ? { ...site, surface: { type: "solid" as const, solid: "ball" } } : site)),
    }));
    const { depths: [depth], told } = sink(ball);
    const pressure: number = WEIGHT / (Math.PI * depth! * (2 * radius - depth!));
    near(depth!, (0.02 * pressure) / ((2 * WEIGHT) / AREA), 1e-3, "the depth that its own cap gives");
    assert.deepEqual([depth! > 0.01, told.includes("uncalculated")], [true, false]);
  });

  test("a load without a mass or an area is told, and nothing goes in", (): void => {
    const light = sink(drive({}, (rig) => (rig.id === "crate" ? { ...rig, links: rig.links.map((link) => ({ ...link, mass: null })) } : rig)));
    assert.deepEqual([light.depths, light.told], [[], ["uncalculated"]]);
    const sharp = sink(drive({}, (rig) => ({ ...rig, sites: (rig.sites ?? []).map((site) => ({ ...site, surface: { type: "point" as const } })) })));
    assert.deepEqual([sharp.depths, sharp.told], [[], ["uncalculated"]]);
  });
});

describe("What relations bear of the bodies above them", (): void => {
  const always = spanOf(atMoment("begin"), atMoment("end"));

  test("a body that stands on two of them divides its weight, and one on top of it goes with it", (): void => {
    // The crate stands on two fixed things, once by a stated share.
    const read = (share?: number) =>
      withTimed(createDrive([
        { ...meetAt("first", always, onBody("cart", "top"), onBody("crate", "under")), ...(share === undefined ? {} : { load: { type: "share", share } }) },
        meetAt("second", always, onBody("crate"), onBody("box")),
      ]), ({ staging }) => bearingWeights(staging, [FIRST, FIRST + 1]).map(({ bearer, weight }) => [bearer, weight! / WEIGHT]));
    for (const [share, want] of [[undefined, 0.5], [0.8, 0.8]] as const) {
      const [first, second, ...others] = read(share);
      assert.deepEqual([first![0], second![0], others], [0, 1, []]);
      near(first![1]!, want, 1e-12, "the first share");
      near(second![1]!, 1 - want, 1e-12, "the second share");
    }
  });

  test("a weight that is unknown is no number", (): void => {
    withTimed(drive({}, (rig) => (rig.id === "crate" ? { ...rig, links: rig.links.map((link) => ({ ...link, mass: null })) } : rig)), ({ staging }) => {
      assert.deepEqual(bearingWeights(staging, [FIRST]).map(({ weight }) => weight), [null]);
    });
  });
});
