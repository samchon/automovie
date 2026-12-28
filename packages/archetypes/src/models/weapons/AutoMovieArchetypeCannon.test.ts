import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { FIELD_GUN_CARRIAGE } from "../../internal/firearm-geometry/FIELD_GUN_CARRIAGE";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCannon } from "./AutoMovieArchetypeCannon";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());
const POUND: number = AutoMovieArchetypeUnits.POUND;
const INCH: number = AutoMovieArchetypeUnits.INCH;

function near(actual: number, expected: number, label: string, tol: number = 1e-9): void {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label}: ${actual}, ${expected} expected`,
  );
}

test("weighs each mortar as its piece and its bed", (): void => {
  for (const [model, pounds] of [
    ["siege10", 1852 + 1830],
    ["coehorn24", 164 + 132],
  ] as const) {
    const mortar = AutoMovieArchetypeCannon.part({ kind: "mortar", model });
    const publication = requireArchetypeFixture(
      compiler.model.compile(A.model(`mortar-${model}`, A.use(mortar))),
    );
    near(publication.model.properties!.mass, pounds * POUND, model);
  }
});

test("runs a naval gun and its carriage back together by the authored recoil", (): void => {
  const recoil = AutoMovieArchetypeCannon.REFERENCE.navalGun.recoil;
  const naval = AutoMovieArchetypeCannon.part({ kind: "navalGun" });
  const publication = requireArchetypeFixture(
    compiler.model.compile(A.model("naval-gun", A.use(naval, { seed: 1 }))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  const restAll = archetypeExtent(reader, "z", undefined, { recoil: [0] });
  const recoiledAll = archetypeExtent(reader, "z", undefined, { recoil: [recoil] });
  near(
    (restAll.low + restAll.high) / 2 - (recoiledAll.low + recoiledAll.high) / 2,
    recoil,
    "whole gun runs back",
  );
});

test("stands every naval truck on the deck and rolls it back without slipping, at two carriage sizes", (): void => {
  const reference = AutoMovieArchetypeCannon.REFERENCE.navalGun;
  for (const [fore, hind] of [
    [reference.frontWheelDiameter, reference.wheelDiameter],
    [14 * INCH, 14 * INCH],
  ] as const) {
    readObjects(
      {
        gun: AutoMovieArchetypeCannon.part({
          kind: "navalGun",
          frontWheelDiameter: fore,
          wheelDiameter: hind,
        }),
      },
      ({ extent, port }) => {
        near(extent("gun").min.y, 0, "naval gun on the deck", 1e-6);
        for (const [spin, diameter] of [
          ["foreLeftSpin", fore],
          ["foreRightSpin", fore],
          ["hindLeftSpin", hind],
          ["hindRightSpin", hind],
        ] as const) {
          const radius = diameter / 2;
          const still = port("gun", `joint:${spin}`, { recoil: 0 });
          const turned = port("gun", `joint:${spin}`, { recoil: reference.recoil });
          const dot = still.along.reduce((sum, v, k) => sum + v * turned.along[k]!, 0);
          near(dot, Math.cos(reference.recoil / radius), `${spin} rolls by the recoil`, 1e-6);
          near(still.at[1], radius, `${spin} on the deck`, 1e-6);
        }
      },
    );
  }
});

test("pans and tilts a swivel gun by its tiller within its stops, and lays a naval gun within its quoin's", (): void => {
  for (const [params, joint, raised, lowered] of [
    [{ kind: "swivelGun" } as const, "elevation", 30, -30],
    [{ kind: "swivelGun", length: 0.7, kg: 30 } as const, "elevation", 30, -30],
    [{ kind: "navalGun" } as const, "elevation", 10, -5],
  ] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        A.model(`gun-${params.kind}`, A.use(AutoMovieArchetypeCannon.part(params), { seed: 1 })),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
    );
    const read = (travel: number) =>
      reader.read({ type: "pose", state: { [joint]: [travel] } });
    for (const stop of [raised, lowered])
      assert.equal(read(stop).success, true, `${joint} reaches ${stop}`);
    for (const beyond of [raised + 1, lowered - 1])
      requireDrawnFaults(read(beyond), `${joint} at ${beyond}`);
    const height = (travel: number, site: string): number =>
      requireArchetypeFixture(read(travel)).affordances.find(
        ({ id }) => id === site,
      )!.frame.translation.y;
    assert.ok(height(raised, "mouth") > height(0, "mouth"), "muzzle rises");
    if (params.kind === "swivelGun")
      assert.ok(height(raised, "tiller") < height(0, "tiller"), "tiller sinks");
  }
});

test("turns a swivel gun round and round in its socket", (): void => {
  const swivel = AutoMovieArchetypeCannon.part({ kind: "swivelGun" });
  const reader = requireArchetypeFixture(
    compiler.model.prepare(
      requireArchetypeFixture(
        compiler.model.compile(A.model("swivel", A.use(swivel, { seed: 1 }))),
      ),
      { tables: ["pose"], sites: [] },
    ),
  );
  for (const turn of [540, -540])
    assert.equal(
      reader.read({ type: "pose", state: { traverse: [turn] } }).success,
      true,
      `${turn} degrees`,
    );
});

describe("the 6-pdr field gun against the 1862 Ordnance Manual", (): void => {
  /** Its tube is 34.91 in from the trunnions to the muzzle's face (p. 19). */
  const TUBE: number = 34.91 * INCH;

  /** Its base ring lies behind the trunnions by the rest of the 60 in from the ring to the face. */
  const BEHIND: number = 25.09 * INCH;

  /** Half its base ring's 10.3 in diameter. */
  const RING: number = 5.15 * INCH;

  /** Mordecai's mountain howitzer screw, ten threads to the inch, borrowed. */
  const PITCH: number = INCH / 10;

  const part = AutoMovieArchetypeCannon.part();
  const buildGun = () => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(A.model("field-gun", A.use(part))),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["extent", "pose", "state"],
        sites: [],
      }),
    );
    return { publication, reader };
  };
  let gun: ReturnType<typeof buildGun>;
  beforeAll((): void => {
    gun = buildGun();
  });

  const affordance = (
    publication: ReturnType<typeof buildGun>["publication"],
    id: AutoMovieArchetypeCannon.Affordance,
  ) => publication.model.affordances.find((site) => site.id === id)!;

  test("stands the trunnions 43.1 in up and 0.5 in behind the axle on 57 in wheels 60 in apart, weighing piece and carriage", (): void => {
    const { publication, reader } = gun;
    readObjects({ gun: part }, ({ port }) => {
      const trunnions = port("gun", "joint:elevation").at;
      near(trunnions[1], FIELD_GUN_CARRIAGE.trunnionHeight, "trunnions' height");
      near(trunnions[2], -FIELD_GUN_CARRIAGE.trunnionBehind, "trunnions behind the axle");
    });
    near(archetypeExtent(reader, "y").low, 0, "wheels on the ground");
    near(
      affordance(publication, "leftWheel").frame.translation.x -
        affordance(publication, "rightWheel").frame.translation.x,
      60 * INCH,
      "track",
    );
    near(publication.model.properties!.mass, (884 + 900) * POUND, "weight");
  });

  test("both carriage wheels turn freely through recoil and return to battery", (): void => {
    const { reader } = gun;
    for (const turn of [-126.63799864750894, 720, -720]) {
      const pose = reader.read({
        type: "pose",
        state: { leftSpin: [turn], rightSpin: [turn] },
      });
      assert.ok(pose.success, pose.success ? undefined : JSON.stringify(pose.errors));
    }
  });

  test("agrees with the carriage's table and the tube's on where the muzzle stands, the trail behind on the ground", (): void => {
    const { publication, reader } = gun;
    const front: number = 28.5 * INCH;
    const muzzle: number = affordance(publication, "mouth").frame.translation.z;
    near(muzzle - front, 5.91 * INCH, "muzzle ahead of the wheels (p. 74)");
    near(muzzle, TUBE - FIELD_GUN_CARRIAGE.trunnionBehind, "muzzle by the tube's table");
    near(
      front - archetypeExtent(reader, "z").low,
      116.6 * INCH,
      "trail's end",
    );
    near(archetypeExtent(reader, "y").low, 0, "stock on the ground");
  });

  test("bores the vent through the breech's top at 80 degrees to the axis, a quarter bore above the bore's bottom", (): void => {
    const { publication } = gun;
    const vent = affordance(publication, "vent");
    const lean: number = (80 * Math.PI) / 180;
    near(vent.frame.translation.y, FIELD_GUN_CARRIAGE.trunnionHeight + (10.3 / 2) * INCH, "on the breech's top");
    near(
      vent.frame.translation.z,
      (34.91 -
        0.5 -
        57.5 +
        3.67 / 4 -
        (10.3 / 2 - 3.67 / 2) / Math.tan(lean)) *
        INCH,
      "orifice",
    );
    const out: IAutoMovieVector3 = AutoMovieGeometryTransform.axis(
      vent.frame,
      "y",
    );
    near(out.y, Math.sin(lean), "leans up");
    near(out.z, -Math.cos(lean), "leans to the rear");
  });

  test("raises the muzzle about the trunnions from 8 degrees down to 12 up, and no further (p. 74)", (): void => {
    const sunk = (degrees: number): number => {
      const turn: number = (degrees * Math.PI) / 180;
      return BEHIND * Math.sin(turn) - RING * (1 - Math.cos(turn));
    };
    readObjects({ gun: part }, ({ site }) => {
      const level: number = site("gun", "mouth").at[1];
      const height = (degrees: number): number =>
        site("gun", "mouth", { screw: (360 * sunk(degrees)) / PITCH }).at[1];
      near(height(12) - level, TUBE * Math.sin((12 * Math.PI) / 180), "raised", 1e-4);
      near(level - height(-8), TUBE * Math.sin((8 * Math.PI) / 180), "lowered", 1e-4);
    });
    readPart(part, ({ follows }) => {
      const maxTurns: number = (360 * sunk(12)) / PITCH;
      const minTurns: number = (360 * sunk(-8)) / PITCH;
      assert.throws(() => follows("elevation", "screw", maxTurns + 90));
      assert.throws(() => follows("elevation", "screw", minTurns - 90));
    });
  });

  test("keeps the screw's head under the base ring from stop to stop, a turn sinking it a tenth of an inch", (): void => {
    readPart(part, ({ follows }) => {
      for (const degrees of [-8, 0, 12]) {
        const turn: number = (degrees * Math.PI) / 180;
        const sunk: number =
          BEHIND * Math.sin(turn) - RING * (1 - Math.cos(turn));
        const screwTurns: number = (360 * sunk) / PITCH;
        near(follows("elevation", "screw", screwTurns), degrees, `${degrees} degrees`, 1e-4);
        near(follows("screwRise", "screw", screwTurns), sunk, `${degrees}: the head misses the ring`, 1e-6);
      }
    });
  });

  test("draws the lanyard 12 ft behind the primer and reports driving the screw and the elevation together", (): void => {
    const { publication, reader } = gun;
    const primer = affordance(publication, "primer").frame.translation;
    const lanyard = affordance(publication, "lanyard").frame.translation;
    near(primer.z - lanyard.z, 144 * INCH, "lanyard");
    const conflict = reader.read({
      type: "pose",
      state: { screw: [0], elevation: [1] },
    });
    requireDrawnFaults(conflict);
  });

  test("keeps dual detail invariants across cannon kinds", (): void => {
    assertPartDualDetail({
      field: part,
      mortar: AutoMovieArchetypeCannon.part({ kind: "mortar" }),
      swivel: AutoMovieArchetypeCannon.part({ kind: "swivelGun" }),
    });
  });
});
