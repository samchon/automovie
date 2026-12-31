import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { FIELD_GUN_CARRIAGE } from "../../internal/firearm-geometry/FIELD_GUN_CARRIAGE";
import { partPort } from "../../internal/part-templates/partPort";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertDetailSurface } from "../../internal/test/archetypes/assertDetailSurface";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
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

test("meets the breech and chase at a moulding station and between stations", () => {
  // The 52% and 52.5% mouldings stand at 97.5% and 100% of the reinforce radius.
  for (const [trunnionToFace, scale] of [[0.72, 0.975], [0.71625, 0.9875]] as const) {
    const build = { tube: { baseRing: 1.5, trunnionToFace } };
    const high = AutoMovieArchetypeCannon.create({
      kind: "fieldGun", recoil: 1.6, detail: "high", build,
    }, 1);
    const part = AutoMovieArchetypeCannon.part({ build });
    const fitted = AutoMovieArchetypePart.model("fitted", AutoMovieArchetypePart.use(part, { detail: "high" }));
    for (const declaration of [high, fitted]) {
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const { model } = publication;
      const scene = requireArchetypeFixture(compiler.model.product(declaration, { type: "scene" }));
      const origin = AutoMovieGeometryTransform.identity();
      const mouth = model.affordances.find(({ id }) => id === "mouth");
      assert.ok(mouth);
      near(mouth.frame.translation.z, trunnionToFace - 0.5 * INCH, "face ahead of the axle", 1e-6);
      const clear = new Set(scene.materials.filter((m) => m.opacity === 0).map((m) => m.id));
      for (const piece of ["breech", "chase"]) {
        const radii: number[] = [];
        for (const { id, material, geometry, transform } of scene.parts) {
          if (!id.includes(piece) || (material !== null && clear.has(material))) continue;
          assert.ok(geometry.type === "mesh", id);
          assertDetailSurface(geometry.mesh, id, false);
          const p = geometry.mesh.positions;
          for (let i = 0; i < p.length; i += 3) {
            const point = { x: p[i]!, y: p[i + 1]!, z: p[i + 2]! };
            const { x, y, z } = AutoMovieGeometryTransform.compose(
              transform ?? origin, { ...origin, translation: point },
            ).translation;
            if (Math.abs(z + 0.5 * INCH) < 1e-6)
              radii.push(Math.hypot(x, y - 43.1 * INCH));
          }
        }
        assert.ok(radii.length > 0, piece);
        near(Math.min(...radii), 3.67 * INCH / 2, piece + " bore", 1e-6);
        near(Math.max(...radii), scale * 5.15 * INCH, piece + " casting", 1e-6);
      }
    }
  }
});

test("seats a mortar on the bed normal as its angle and trunnion height change", () => {
  for (const [laid, mortar] of [[30, 0.35], [45, 0.4], [60, 0.5]] as const) {
    const params = { kind: "mortar", model: "siege10", build: { laid, mortar } } as const;
    const declaration = AutoMovieArchetypeCannon.create(params);
    const publication = requireArchetypeFixture(compiler.model.compile(declaration));
    const { model } = publication;
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const pieces = (name: string) => model.parts.filter((p) => p.name === name).map((p) => p.id);
    const bed = archetypeExtent(reader, "y", pieces("bed"));
    const tube = archetypeExtent(reader, "y", pieces("tube"));
    const angle = laid * Math.PI / 180;
    const axle = (16 + 40 * mortar) * INCH;
    const rise = 14 * INCH * Math.sin(angle);
    const reach = 14 * INCH * Math.cos(angle);
    near(bed.high, 16 * INCH, "top of bed");
    near(tube.low, axle - rise - 10 * INCH * Math.cos(angle), "bottom of casting", 1e-6);
    assert.equal(tube.low < bed.high, laid !== 60);
    const scene = requireArchetypeFixture(compiler.model.product(declaration, { type: "scene" }));
    const seat = scene.fits?.find(({ parts }) =>
      parts.some((id) => pieces("bed").includes(id)) && parts.some((id) => pieces("tube").includes(id)));
    assert.ok(seat && seat.depth !== undefined);
    near(seat.depth, Math.max(0, bed.high - tube.low), "permitted depth from the seated solids");
    const mouth = model.affordances.find(({ id }) => id === "mouth");
    assert.ok(mouth);
    near(mouth.frame.translation.y, axle + rise, "model muzzle height");
    near(mouth.frame.translation.z, reach, "model muzzle reach");
    readObjects({ mortar: AutoMovieArchetypeCannon.part(params) }, ({ site }) => {
      const { at, out } = site("mortar", "mouth");
      near(at[1], axle + rise, "installed muzzle height");
      near(at[2], reach, "installed muzzle reach");
      near(out[1], Math.sin(angle), "installed muzzle direction");
    });
  }
});

test("identifies the missing second member of a mortar bed fit", () => {
  const mortar = AutoMovieArchetypeCannon.create({ kind: "mortar", model: "coehorn24" });
  const broken = compiler.model.compile({
    ...mortar,
    fits: [{ ...mortar.fits![0]!, parts: ["bed", "missingTube"] }],
  });
  assert.ok(!broken.success);
  assert.ok(broken.errors.some(({ segments, value }) =>
    segments.slice(-4).join(".") === "fits.0.parts.1" && value === "missingTube"),
    JSON.stringify(broken.errors));
});

test("keeps paired and single spokes and reports the original invalid wheel count", () => {
  for (const spokes of [14, 9, 2, 3.5, 0x1_0000_0000]) {
    const build = { carriage: { spokes } };
    const model = AutoMovieArchetypeCannon.create({ kind: "fieldGun", recoil: 1.6, build }, 1);
    const part = AutoMovieArchetypePart.model("gun", AutoMovieArchetypePart.use(AutoMovieArchetypeCannon.part({ build })));
    for (const source of [model, part]) {
      const result = compiler.model.compile(source);
      if (spokes === 14 || spokes === 9) {
        const { model: compiled } = requireArchetypeFixture(result);
        const bars = compiled.parts.filter(({ id }) => id.includes("spoke-"));
        const perWheel = source === model && spokes === 14 ? 7 : spokes;
        assert.equal(bars.length, 2 * perWheel);
        for (const side of ["left", "right"]) {
          const wheel = source === model ? `wheel-${side}` : `${side}WheelBody`;
          assert.equal(bars.filter(({ id }) => id.includes(wheel)).length, perWheel, wheel);
        }
      } else {
        assert.ok(!result.success);
        assert.ok(result.errors.some(({ segments, value }) =>
          segments.at(-1) === "spokes" && value === spokes), JSON.stringify(result.errors));
        assert.ok(result.value);
        const { parts, affordances } = result.value.model;
        assert.ok(parts.every(({ id }) => !id.includes("spoke-")));
        for (const name of ["leftWheel", "rightWheel", "mouth"])
          assert.ok(affordances.some(({ id }) => id === name), name);
      }
    }
  }
});

test("keeps the carriage's recoil and elevation in the turned deck frame", () => {
  const gun = AutoMovieArchetypeCannon.part({ kind: "navalGun", recoil: 0.6 });
  const mount = partPort([3, 1, -2], "both", { turns: [{ axis: "y", degrees: 90 }] });
  const fitted = AutoMovieArchetypePart.assemble({
    base: "deck",
    uses: { deck: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ seat: mount })), gun: AutoMovieArchetypePart.use(gun) },
    joins: { carriage: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("deck", "seat"), AutoMovieArchetypePart.ref("gun", "base")) },
    ports: { base: AutoMovieArchetypePart.ref("deck", "seat") },
    sites: { face: AutoMovieArchetypePart.ref("gun", "mouth") },
    controls: { run: AutoMovieArchetypePart.ref("gun", "recoil"), lift: AutoMovieArchetypePart.ref("gun", "elevation") },
  });
  readObjects({ fitted, gun }, ({ site }) => {
    for (const [run, lift] of [[0, -5], [0.3, 2.5], [0.6, 10]] as const) {
      const local = site("gun", "mouth", { recoil: run, elevation: lift });
      const world = site("fitted", "face", { run, lift });
      near(world.at[0], 3 + local.at[2], "deck recoil");
      near(world.at[1], 1 + local.at[1], "deck elevation");
      near(world.at[2], -2 - local.at[0], "fixed lateral axis");
      near(world.out[0], Math.cos(lift * Math.PI / 180), "bore along deck");
      near(world.out[1], Math.sin(lift * Math.PI / 180), "bore above deck");
    }
  });
  readPart(fitted, (part) => part.refuses({ run: 0.61 }, { lift: 11 }, { lift: -6 }));
});

test("weighs each mortar as its piece and its bed", (): void => {
  for (const [model, pounds] of [
    ["siege10", 1852 + 1830],
    ["coehorn24", 164 + 132],
  ] as const) {
    const mortar = AutoMovieArchetypeCannon.part({ kind: "mortar", model });
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypePart.model(`mortar-${model}`, AutoMovieArchetypePart.use(mortar))),
    );
    near(publication.model.properties!.mass, pounds * POUND, model);
  }
});

test("runs a naval gun and its carriage back together by the authored recoil", (): void => {
  const recoil = AutoMovieArchetypeCannon.REFERENCE.navalGun.recoil;
  const naval = AutoMovieArchetypeCannon.part({ kind: "navalGun" });
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("naval-gun", AutoMovieArchetypePart.use(naval, { seed: 1 }))),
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
        AutoMovieArchetypePart.model(`gun-${params.kind}`, AutoMovieArchetypePart.use(AutoMovieArchetypeCannon.part(params), { seed: 1 })),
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
        compiler.model.compile(AutoMovieArchetypePart.model("swivel", AutoMovieArchetypePart.use(swivel, { seed: 1 }))),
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
      compiler.model.compile(AutoMovieArchetypePart.model("field-gun", AutoMovieArchetypePart.use(part))),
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

  test("keeps the vent depth in metres when the carriage receives a named bore", () => {
    const tube = AutoMovieArchetypeCannon.part({ bore: { dimension: "calibre" } });
    for (const calibre of [0.09, 0.1]) {
      const use = AutoMovieArchetypePart.use(tube, {
        draw: { family: "fieldGun", units: { calibre: "m" }, fixed: { calibre } },
      });
      const { model } = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("drawnGun", use)));
      const vent = model.affordances.find(({ id }) => id === "vent");
      const primer = model.affordances.find(({ id }) => id === "primer");
      const mouth = model.affordances.find(({ id }) => id === "mouth");
      assert.ok(vent && vent.depth !== undefined && primer && mouth);
      const angle = 80 * Math.PI / 180;
      const wall = RING - calibre / 2;
      near(vent.depth, wall / Math.sin(angle), "length through the wall");
      near(vent.frame.translation.z,
        (34.91 - 0.5 - 57.5) * INCH + calibre / 4 - wall / Math.tan(angle),
        "the vent meets the bore a quarter calibre from the bottom");
      assert.deepEqual(primer.frame, vent.frame);
      near(mouth.frame.translation.z, 34.41 * INCH, "unchanged muzzle");
    }
  });

  test("translates one turn by the supplied screw pitch in either direction", () => {
    for (const pitch of [0.002, 0.004]) {
      const fitted = AutoMovieArchetypeCannon.part({ build: { screw: { pitch } } });
      readPart(fitted, ({ follows }) => {
        for (const turns of [-1, 0.5, 1])
          near(follows("screwRise", "screw", turns * 360), pitch * turns, "head travel");
      });
    }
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
