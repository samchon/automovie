import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSeat } from "./AutoMovieArchetypeSeat";

const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
const cosine = (degrees: number): number => Math.cos((degrees * Math.PI) / 180);

const GRIPS = ["frontLeftGrip", "frontRightGrip", "rearLeftGrip", "rearRightGrip"];
const CORNERS = ["backTopDrape", "leftArm", "leftCornerSeat", "rightArm", "rightCornerSeat"];

test("stands every named seat on the floor with its own contacts", (): void => {
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(AutoMovieArchetypeSeat.KINDS.map((kind) => [kind, AutoMovieArchetypeSeat.part({ kind })])),
  );
  try {
    for (const [kind, seat, front, top, mass, sites] of [
      ["dining", 0.445, 0.215, 0.855, 5, ["back", "grip"]],
      ["office", 0.45, 0.2275, 0.87, 15, ["back", "grip", "leftArm", "rightArm"]],
      ["armchair", 0.42, 0.215, 0.83, 20, ["back", "grip", ...CORNERS, ...GRIPS]],
      ["stool", 0.45, 0.16, 0.45, 3, []],
      ["barStool", 0.79, 0.16, 0.79, 6, ["footrest", "leftFootrest", "rightFootrest"]],
      ["bench", 0.4575, 0.28, 0.9125, 18, ["back", "grip", "top", ...GRIPS]],
      ["backlessBench", 0.4575, 0.28, 0.4575, 18, ["top", ...GRIPS]],
      ["sofa", 0.42, 0.275, 0.82, 40, ["back", "grip", "top", ...CORNERS]],
    ] as const) {
      const { min, max } = fixture.extent(kind);
      assert.ok(Math.abs(min.y) <= 1e-6, `${kind} stands at ${min.y}`);
      assert.ok(Math.abs(max.y - top) <= 1e-6, `${kind} tops at ${max.y}`);
      const { at, out } = fixture.port(kind, "seat");
      assert.ok(Math.hypot(at[0], at[1] - seat, at[2] - front) <= 1e-6, `${kind}: ${at.join()}`);
      assert.ok(Math.abs(out[1] - 1) <= 1e-9, kind);
      assert.ok(Math.abs(fixture.weigh(kind).mass - mass) <= 1e-6, kind);
      assert.deepEqual([...fixture.sites(kind)].sort(), ["seat", ...sites].sort(), kind);
    }
  } finally {
    fixture.close();
  }
});

test("swivels an office chair without a stop and leans its back up to 25 degrees", (): void =>
  readPart(AutoMovieArchetypeSeat.part({ kind: "office" }), (chair) => {
    chair.stands("seat", [0, 0.45, 0.2275], [0, 1, 0]);
    for (const turn of [90, 450]) chair.shifts("seat", { swivel: turn }, [0.2275, 0, -0.2275]);
    for (const lean of [10, 25])
      chair.shifts("grip", { recline: lean }, [
        0,
        0.425 * (cosine(lean) - 1) - 0.015 * sine(lean),
        -0.425 * sine(lean) - 0.015 * (cosine(lean) - 1),
      ]);
    chair.shifts("seat", { recline: 25 }, [0, 0, 0]);
    chair.shifts("leftArm", { recline: 25 }, [0, 0, 0]);
    chair.refuses({ recline: 26 }, { recline: -1 });
  }));

test("rests each foot of a bar stool on its half of the bar", (): void =>
  readPart(AutoMovieArchetypeSeat.part({ kind: "barStool" }), (stool) => {
    const leg = 0.14 * Math.SQRT1_2;
    stool.stands("footrest", [0, 0.34, leg], [0, 1, 0]);
    stool.stands("leftFootrest", [0.5 * leg, 0.34, leg], [0, 1, 0]);
    stool.stands("rightFootrest", [-0.5 * leg, 0.34, leg], [0, 1, 0]);
  }));

test("keeps the stated pan and footrest heights when drawing seat diagonals", () => {
  const stool = AutoMovieArchetypeSeat.part({
    kind: "barStool", seatHeight: 0.8, seatWidth: 0.4, leg: 0.06, footrestDrop: 0.38,
  });
  assert.notEqual(stool.base, "drawn");
  assert.ok(!("drawn" in stool.uses));
  readPart(stool, (part) => {
    part.stands("seat", [0, 0.8, 0.2]);
    part.stands("footrest", [0, 0.42, 0.17 * Math.SQRT1_2]);
  });
  const sofa = AutoMovieArchetypeSeat.part({
    kind: "sofa", seatHeight: 0.48, seatWidth: 0.6, seatDepth: 0.5, cornerGap: 0.01,
  });
  assert.notEqual(sofa.base, "drawn");
  assert.ok(!("drawn" in sofa.uses));
  readPart(sofa, (part) => {
    const reach = 0.375 - 0.005 * Math.SQRT1_2;
    part.stands("seat", [0, 0.48, 0.25]);
    part.stands("leftCornerSeat", [0.6 - reach, 0.48, reach - 0.25]);
  });
});

test("widens a shared seat by its places", (): void =>
  readPart(AutoMovieArchetypeSeat.part({ kind: "bench", places: 3 }), (bench) => {
    bench.spans([-0.915, 0, -0.31], [0.915, 0.9125, 0.28]);
    bench.stands("frontLeftGrip", [0.885, 0.4375, 0.18], [0, -1, 0]);
    bench.stands("rearRightGrip", [-0.885, 0.4375, -0.18], [0, -1, 0]);
    assert.ok(Math.abs(bench.weigh().mass - 27) <= 1e-9);
  }));

test("lifts a sofa on feet by the boards that hang under it", (): void =>
  readPart(AutoMovieArchetypeSeat.part({ kind: "sofa", footHeight: 0.1 }), (sofa) => {
    sofa.spans([-0.6, 0, -0.305], [0.6, 0.82, 0.275]);
    sofa.stands("frontLeftGrip", [0.45, 0.115, 0.26], [0, -1, 0]);
    sofa.stands("rearRightGrip", [-0.45, 0.115, -0.26], [0, -1, 0]);
    const side = 0.55 * Math.SQRT1_2;
    const reach = Math.SQRT1_2 * (side + 0.5 * (side - 0.005));
    sofa.stands("leftCornerSeat", [0.55 - reach, 0.42, reach - 0.275], [0, 1, 0]);
    sofa.stands("rightCornerSeat", [reach - 0.55, 0.42, reach - 0.275], [0, 1, 0]);
    const { along } = sofa.port("leftCornerSeat");
    assert.ok(
      Math.hypot(along[0] - Math.SQRT1_2, along[1], along[2] - Math.SQRT1_2) <= 1e-9,
      "the left corner faces out of it",
    );
  }));

test("builds a wing chair without a name from its parts", (): void =>
  readPart(
    AutoMovieArchetypeSeat.part({ form: { ...AutoMovieArchetypeSeat.FORMS.dining, name: "wing chair", arms: "panels" }, mass: 14 }),
    (chair) => {
      chair.spans([-0.29, 0, -0.245], [0.29, 0.83, 0.215]);
      assert.ok(Math.abs(chair.weigh().mass - 14) <= 1e-9);
      assert.ok(!chair.sites().includes("backTopDrape"));
      assert.ok(chair.sites().includes("leftCornerSeat"));
    },
  ));

test("keeps the seat, the support and the mass under a detailed pan", (): void => {
  const part = AutoMovieArchetypeSeat.part({
    drawings: { "body-pan": { type: "bevel", width: 0.43, height: 0.04, depth: 0.43, inset: 0.01 } },
  });
  const read = (detail: "low" | "high") => {
    let result: unknown;
    readPart(AutoMovieArchetypePart.use(part, { detail }), (chair) => {
      result = [chair.weigh(), chair.port("seat"), chair.port("base"), chair.sites()];
    });
    return result;
  };
  assert.deepEqual(read("high"), read("low"));
});

test("refuses a seat lower than its pan is thick", (): void =>
  refusePart(AutoMovieArchetypeSeat.part({ seatHeight: 0.03 }), /heights must increase/));

test("publishes fracture energy and separable fragments on legged seats", (): void => {
  const dining = AutoMovieArchetypeSeat.part({ kind: "dining", fractureEnergy: 120 });
  assert.deepEqual(dining.flight, { outcome: { fracture: 120 } });
  const ids = (dining.fragments ?? []).map((f) => f.id);
  assert.deepEqual(ids, ["leg-frontLeft", "leg-frontRight", "leg-rearLeft", "leg-rearRight", "back"]);
  assert.deepEqual(dining.fragments?.find((f) => f.id === "back")?.sites, ["back", "grip"]);

  const barStool = AutoMovieArchetypeSeat.part({ kind: "barStool", fractureEnergy: 80 });
  assert.deepEqual(
    (barStool.fragments ?? []).map((f) => f.id),
    ["leg", "footrest"],
  );
  assert.deepEqual(
    barStool.fragments?.find((f) => f.id === "footrest")?.sites,
    ["footrest", "leftFootrest", "rightFootrest"],
  );
});

test("joins all four keyed leg copies on round stools instead of an unkeyed reference", (): void => {
  const stool = AutoMovieArchetypeSeat.part({ kind: "stool", mass: 5 });
  assert.ok(!("body-leg" in stool.joins), "round stool must not join unkeyed body-leg");
  for (const key of ["0", "1", "2", "3"] as const) {
    assert.ok(`body-leg-${key}` in stool.joins, `missing join body-leg-${key}`);
    const join = stool.joins[`body-leg-${key}`];
    assert.equal(join?.to.key, key);
  }
});
