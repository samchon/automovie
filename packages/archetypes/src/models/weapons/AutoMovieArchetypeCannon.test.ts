import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { FIELD_GUN_CARRIAGE } from "../../internal/firearm-geometry/FIELD_GUN_CARRIAGE";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMoviePartUse,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeStageCarriage } from "./AutoMovieArchetypeStageCarriage";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeCannon } from "./AutoMovieArchetypeCannon";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());
const POUND: number = AutoMovieArchetypeUnits.POUND;
const INCH: number = AutoMovieArchetypeUnits.INCH;

function near(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 1e-9,
    `${label}: ${actual}, ${expected} expected`,
  );
}

test("weighs each mortar as its piece and its bed", (): void => {
  for (const [model, pounds] of [
    ["siege10", 1852 + 1830],
    ["coehorn24", 164 + 132],
  ] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCannon.create({
          kind: "mortar",
          model,
        }),
      ),
    );
    near(publication.model.properties!.mass, pounds * POUND, model);
  }
});

test("runs a naval gun and its carriage back together by the authored recoil", (): void => {
  const { recoil } = FIREARM_SIEGE_INPUTS.cannon.navalGun;
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeCannon.create({
        ...FIREARM_SIEGE_INPUTS.cannon.navalGun,
      }, 1),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  // A truck rolls as it runs, so its rim's flats turn; its axle is its middle.
  const middle = (part: string, run: number): number => {
    const { low, high } = archetypeExtent(reader, "z", [part], {
      recoil: [run],
    });
    return (low + high) / 2;
  };
  for (const part of ["tube", "carriage", "truck-fore-left", "truck-hind-right"])
    near(middle(part, 0) - middle(part, recoil), recoil, `${part} runs back`);
});

test("stands every naval truck on the deck and rolls it back without slipping, at two carriage sizes", (): void => {
  const reference = FIREARM_SIEGE_INPUTS.cannon.navalGun;
  for (const [fore, hind] of [
    [reference.frontWheelDiameter, reference.wheelDiameter],
    [14 * INCH, 14 * INCH],
  ] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCannon.create({
          ...reference,
          frontWheelDiameter: fore,
          wheelDiameter: hind,
        }, 1),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["extent", "state"],
        sites: [],
      }),
    );
    const { state } = requireArchetypeFixture(
      reader.read({ type: "state", state: { recoil: [reference.recoil] } }),
    );
    for (const [part, spin, diameter] of [
      ["truck-fore-left", "foreLeftSpin", fore],
      ["truck-fore-right", "foreRightSpin", fore],
      ["truck-hind-left", "hindLeftSpin", hind],
      ["truck-hind-right", "hindRightSpin", hind],
    ] as const) {
      const truck = archetypeExtent(reader, "y", [part]);
      near(truck.low, 0, `${part} on the deck`);
      near(
        state[spin]![0]!,
        (360 * reference.recoil) / (Math.PI * diameter),
        `${part} rolls by the recoil`,
      );
    }
  }
});

test("pans and tilts a swivel gun by its tiller within its stops, and lays a naval gun within its quoin's", (): void => {
  const inputs = FIREARM_SIEGE_INPUTS.cannon;
  for (const [params, joint, raised, lowered] of [
    [inputs.swivelGun, "elevation", 30, -30],
    [{ ...inputs.swivelGun, length: 0.7, mass: 30 }, "elevation", 30, -30],
    [inputs.navalGun, "elevation", 10, -5],
  ] as const) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCannon.create({ ...params }, 1),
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
    if (joint === "elevation") {
      const height = (travel: number, site: string): number =>
        requireArchetypeFixture(read(travel)).affordances.find(
          ({ id }) => id === site,
        )!.frame.translation.y;
      assert.ok(height(raised, "mouth") > height(0, "mouth"), "muzzle rises");
      if (params.kind === "swivelGun")
        assert.ok(height(raised, "tiller") < height(0, "tiller"), "tiller sinks");
    }
  }
});

test("turns a swivel gun round and round in its socket", (): void => {
  const reader = requireArchetypeFixture(
    compiler.model.prepare(
      requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeCannon.create({ ...FIREARM_SIEGE_INPUTS.cannon.swivelGun }, 1),
        ),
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
  const BEHIND: number = 60 * INCH - TUBE;

  /** Half its base ring's 10.3 in diameter. */
  const RING: number = (10.3 / 2) * INCH;

  /** Mordecai's mountain howitzer screw, ten threads to the inch, borrowed. */
  const PITCH: number = INCH / 10;

  const buildGun = () => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCannon.create({
          ...FIREARM_SIEGE_INPUTS.cannon.fieldGun,
        }),
      ),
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

  const assemblyParts = (publication: ReturnType<typeof buildGun>["publication"]) => {
    const features = requireArchetypeFixture(
      compiler.model.product(publication, { type: "features" }),
    );
    return (assembly: string, name: string): string => {
      const member = features.find(({ source: { path } }) =>
        path.length === 2 && path[0] === assembly && path[1] === name);
      assert.ok(member, `${assembly} has ${name}`);
      return member.partId;
    };
  };

  test("stands the trunnions 43.1 in up and 0.5 in behind the axle on 57 in wheels 60 in apart, weighing piece and carriage", (): void => {
    const { publication, reader } = gun;
    const trunnions = affordance(publication, "elevation").frame.translation;
    near(trunnions.y, FIELD_GUN_CARRIAGE.trunnionHeight, "trunnions' height");
    near(trunnions.z, -FIELD_GUN_CARRIAGE.trunnionBehind, "trunnions behind the axle");
    const part = assemblyParts(publication);
    for (const wheel of ["wheel-left", "wheel-right"]) {
      const disc = archetypeExtent(reader, "y", [part(wheel, "disc")]);
      near(disc.size, 57 * INCH, `${wheel} height`);
      near(disc.low, 0, `${wheel} on the ground`);
    }
    near(
      affordance(publication, "leftSpin").frame.translation.x -
        affordance(publication, "rightSpin").frame.translation.x,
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
    const disc = assemblyParts(publication)("wheel-left", "disc");
    const front: number = archetypeExtent(reader, "z", [disc]).high;
    const muzzle: number = affordance(publication, "mouth").frame.translation.z;
    near(muzzle - front, 5.91 * INCH, "muzzle ahead of the wheels (p. 74)");
    near(muzzle, TUBE - FIELD_GUN_CARRIAGE.trunnionBehind, "muzzle by the tube's table");
    near(
      front - archetypeExtent(reader, "z", ["trail"]).low,
      116.6 * INCH,
      "trail's end",
    );
    near(archetypeExtent(reader, "y", ["stock"]).low, 0, "stock on the ground");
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
    const { publication, reader } = gun;
    const level: number = affordance(publication, "mouth").frame.translation.y;
    const height = (elevation: number): number =>
      requireArchetypeFixture(
        reader.read({ type: "pose", state: { elevation: [elevation] } }),
      ).affordances.find((site) => site.id === "mouth")!.frame.translation.y;
    near(height(12) - level, TUBE * Math.sin((12 * Math.PI) / 180), "raised");
    near(level - height(-8), TUBE * Math.sin((8 * Math.PI) / 180), "lowered");
    for (const beyond of [13, -9]) {
      const faulty = reader.read({
        type: "pose",
        state: { elevation: [beyond] },
      });
      requireDrawnFaults(faulty, `${beyond}`);
    }
  });

  test("keeps the screw's head under the base ring from stop to stop, a turn sinking it a tenth of an inch", (): void => {
    const { reader } = gun;
    const top0: number = archetypeExtent(reader, "y", ["screw"]).high;
    for (const degrees of [-8, 0, 12]) {
      const turn: number = (degrees * Math.PI) / 180;
      const sunk: number =
        BEHIND * Math.sin(turn) - RING * (1 - Math.cos(turn));
      const state = { elevation: [degrees] } as const;
      const posed = reader.read({ type: "pose", state });
      assert.equal(posed.success, true, `${degrees}: reported pose`);
      const screwTop: number = archetypeExtent(reader, "y", ["screw"], state)
        .high;
      assert.ok(
        Math.abs(top0 - screwTop - sunk) <= 1e-6,
        `${degrees}: the head misses the ring`,
      );
      const resolved = requireArchetypeFixture(
        reader.read({ type: "state", state }),
      );
      const screwTurns: number = resolved.state.screw![0]!;
      assert.ok(
        Math.abs((screwTurns / 360) * PITCH - sunk) <= 1e-6,
        `${degrees}: the handle's turns`,
      );
    }
  });

  test("closes the breech from behind with the cascabel, the base ring 60 in from the muzzle's face (p. 19)", (): void => {
    const { publication, reader } = gun;
    const part = assemblyParts(publication);
    const breech = archetypeExtent(reader, "z", [part("tube", "breech")]);
    const cascabel = archetypeExtent(reader, "z", [part("tube", "cascabel")]);
    near(cascabel.high, breech.low, "cascabel against the base ring");
    near(
      affordance(publication, "mouth").frame.translation.z - breech.low,
      60 * INCH,
      "ring to face",
    );
  });

  test("sets every wheel's spokes on its outer face, the one away from the carriage", (): void => {
    const { publication, reader } = gun;
    const part = assemblyParts(publication);
    for (const wheel of ["wheel-left", "wheel-right"]) {
      const disc = archetypeExtent(reader, "x", [part(wheel, "disc")]);
      // Wheel No. 1 has fourteen spokes, each opposing pair a single bar.
      const spokes = Array.from({ length: 7 }, (_, i) => part(wheel, `spoke-${i}`));
      assert.equal(new Set(spokes).size, 7, `${wheel} has seven distinct bars`);
      const span = archetypeExtent(reader, "x", spokes);
      if (disc.low > 0)
        near(span.low, disc.high, `${wheel} spokes on the outer face`);
      else near(span.high, disc.low, `${wheel} spokes on the outer face`);
    }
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

  test("declares pure part variants", () => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const changes = (root: IAutoMoviePartUse): boolean =>
      requireArchetypeFixture(session.update(A.model("cannon-part", root)));
    const make = (params?: AutoMovieArchetypeCannon.IPartParams): IAutoMoviePartUse =>
      A.use(AutoMovieArchetypeCannon.part(params));
    const heavyWheel = AutoMovieArchetypeStageCarriage.wheel({
      radius: 0.72,
      boreRadius: 0.04,
      width: 0.08,
      kg: 105,
    });
    try {
      requireArchetypeFixture(session.add(A.model("cannon-part", make())));
      assert.equal(changes(make()), false);
      for (const next of [
        () => make({ kind: "fieldGun", leftWheel: heavyWheel, totalKg: 900 }),
        () => make({ kind: "navalGun" }),
        () => make({ kind: "mortar" }),
        () => make({ kind: "swivelGun" }),
      ]) {
        assert.equal(changes(next()), true);
        assert.equal(changes(next()), false);
      }
    } finally {
      session.close();
    }
  });
});
