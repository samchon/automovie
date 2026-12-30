import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrawbridge as Drawbridge } from "../structure/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeLadder as Ladder } from "../structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetypeRamp as Ramp } from "../structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeElevator as Elevator } from "./AutoMovieArchetypeElevator";
import { AutoMovieArchetypeEscalator as Escalator } from "./AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeMovingWalkway as MovingWalkway } from "./AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetypeStairs as Stairs } from "./AutoMovieArchetypeStairs";

describe("vertical access, conveyance and drawbridge part families (AC32)", () => {
  for (const family of ["escalator", "walkway"] as const)
    for (const kind of ["model", "part"] as const)
      test(`keeps both ${family} panels at their stated opacity on the ${kind}`, () => {
        const compiler = new AutoMovieCompiler();
        try {
          const read = (detail: "low" | "high", opacity: number) => {
            const balustrade = { thickness: 0.012, opacity };
            const colors = { panels: "#85a4bd" };
            const incline = { ...Escalator.REFERENCE, width: 1, handrail: 1, colors, build: { balustrade } };
            const level = { ...MovingWalkway.REFERENCE, length: 6, width: 1, handrail: 1, colors, sides: { balustrade } };
            const declaration = kind === "model"
              ? family === "escalator"
                ? Escalator.create({ ...incline, detail }, 6)
                : MovingWalkway.create({ ...level, detail }, 6)
              : A.model(family, A.use(family === "escalator" ? Escalator.part(incline) : MovingWalkway.part(level), { detail }));
            const model = requireArchetypeFixture(compiler.model.compile(declaration));
            const scene = requireArchetypeFixture(compiler.model.product(model, { type: "scene" }));
            const materials = new Map(scene.materials.map((row) => [row.id, row]));
            for (const side of ["left", "right"]) {
              const panels = scene.parts.filter(({ id }) => id.includes(side + "Panel"));
              // The compiler partitions curved panels into several cells along the incline.
              assert.ok(family === "walkway" ? panels.length === 1 : panels.length > 1, side);
              for (const panel of panels) {
                const material = materials.get(panel.material!);
                assert.equal(material?.baseColor.hex, colors.panels, panel.id);
                assert.equal(material?.opacity, opacity, panel.id);
              }
            }
            const properties = requireArchetypeFixture(compiler.model.product(model, { type: "properties" }));
            assert.ok(properties && Math.abs(properties.mass - 7500) < 1e-6);
            return { properties, sites: model.model.affordances };
          };
          const clear = read("low", 0);
          assert.deepEqual(read("low", 0.625), clear);
          assert.deepEqual(read("high", 0.625), clear);
          assert.deepEqual(read("high", 1), clear);
        } finally {
          compiler.close();
        }
      });

  test("preserves physics, sites, and joints while adding distinct high-detail geometry", () => {
    assertPartDualDetail({
      "stairs-both": Stairs.part({ steps: 5, rail: "both" }),
      "stairs-none": Stairs.part({ steps: 4, rail: "none" }),
      "ramp-both": Ramp.part({ rail: "both", rise: 0.6, slope: 0.08 }),
      "ramp-none": Ramp.part({ rail: "none", rise: 0.6, slope: 0.08 }),
      "ladder-fixed": Ladder.part({ kind: "fixed", rungs: 6 }),
      "ladder-leaning": Ladder.part({ kind: "leaning", rungs: 6 }),
      "elevator-basic": Elevator.part(),
      "elevator-rear-panel": Elevator.part({
        rear: true,
        panel: { floors: 3, lowest: 1.0, pitch: 0.08, button: 0.03, travel: 0.004 },
      }),
      escalator: Escalator.part({ rise: 3.5, incline: 30, speed: 0.5 }),
      movingWalkway: MovingWalkway.part({ length: 12 }),
      drawbridge: Drawbridge.part(),
    });
  });

  test("exposes stairs nosings, ramp slope, ladder rungs and handrails", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const replaced = compiler.parts.replace([
        A.model("stairs", A.use(Stairs.part({ steps: 5, tread: 0.3, riser: 0.18, rail: "both" }))),
        A.model("ramp", A.use(Ramp.part({ rise: 0.6, slope: 0.1, width: 1.2, rail: "both" }))),
        A.model("ladder", A.use(Ladder.part({ kind: "leaning", rungs: 6, spacing: 0.3 }))),
      ]);
      assert.equal(
        replaced.success,
        true,
        JSON.stringify(replaced.success ? null : replaced.errors),
      );

      const stairs = compiler.parts.prepare("stairs", {
        ports: ["step1", "step5", "landing", "leftRail", "rightRail", "leftHandrail"],
        controls: [],
      });
      assert.equal(stairs.success, true, JSON.stringify(stairs.success ? null : stairs.errors));
      const sp = requireArchetypeFixture(stairs.value.pose({}));
      assert.equal(nclose(sp.ports["step1"]!.xyz[1], 0.18, 1e-4), true);
      assert.equal(nclose(sp.ports["step5"]!.xyz[1], 0.9, 1e-4), true);

      const ramp = compiler.parts.prepare("ramp", {
        ports: ["slope", "top", "landing", "leftRail", "rightRail"],
        controls: [],
      });
      assert.equal(ramp.success, true, JSON.stringify(ramp.success ? null : ramp.errors));
      const rp = requireArchetypeFixture(ramp.value.pose({}));
      assert.equal(nclose(rp.ports["top"]!.xyz[1], 0.6, 1e-4), true);
      assert.equal(nclose(rp.ports["top"]!.xyz[2], 6.0, 1e-4), true);

      const ladder = compiler.parts.prepare("ladder", {
        ports: ["rung1", "rung6", "leftRail", "rightRail"],
        controls: [],
      });
      assert.equal(ladder.success, true, JSON.stringify(ladder.success ? null : ladder.errors));
      const lp = requireArchetypeFixture(ladder.value.pose({}));
      assert.ok(lp.ports["rung6"]!.xyz[1] > lp.ports["rung1"]!.xyz[1]);
      assert.ok(lp.ports["rung6"]!.xyz[2] < lp.ports["rung1"]!.xyz[2]);
    } finally {
      compiler.close();
    }
  });

  test("articulates elevator doors/buttons, escalator/walkway run channels and drawbridge leaf while preserving .way", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const replaced = compiler.parts.replace([
        A.model(
          "lift",
          A.use(
            Elevator.part({
              rear: true,
              panel: { floors: 3, lowest: 1.0, pitch: 0.08, button: 0.03, travel: 0.004 },
            }),
          ),
        ),
        A.model("esc", A.use(Escalator.part({ rise: 4, incline: 30, speed: 0.5 }))),
        A.model("walk", A.use(MovingWalkway.part({ length: 12 }))),
        A.model("bridge", A.use(Drawbridge.part())),
      ]);
      assert.equal(
        replaced.success,
        true,
        JSON.stringify(replaced.success ? null : replaced.errors),
      );

      // Elevator slides front/rear doors and presses call & floor buttons.
      const lift = compiler.parts.prepare("lift", {
        ports: ["entrance", "rearEntrance", "inside", "call", "floorButton1", "floorButton3"],
        controls: ["leftDoor", "rightDoor", "rearLeftDoor", "call", "floorButton1"],
      });
      assert.equal(lift.success, true, JSON.stringify(lift.success ? null : lift.errors));
      const l0 = requireArchetypeFixture(
        lift.value.pose({ leftDoor: 0, rightDoor: 0, rearLeftDoor: 0, call: 0, floorButton1: 0 }),
      );
      const l1 = requireArchetypeFixture(
        lift.value.pose({ leftDoor: 0.4, rightDoor: 0.4, rearLeftDoor: 0.4, call: 0.003, floorButton1: 0.003 }),
      );
      assert.ok(l1.ports["call"]!.xyz[2] < l0.ports["call"]!.xyz[2]);
      assert.ok(l1.ports["floorButton1"]!.xyz[2] > l0.ports["floorButton1"]!.xyz[2]);

      // Escalator exposes run channel, grounds and curve sites; Escalator.way stays intact.
      const esc = compiler.parts.prepare("esc", {
        ports: [
          "lowerLanding",
          "upperLanding",
          "lowerRun",
          "lowerBend",
          "incline",
          "upperBend",
          "upperRun",
          "lowerCurve",
          "inclineFoot",
          "inclineHead",
          "upperCurve",
          "leftHandrail",
          "rightHandrail",
          "step0",
        ],
        controls: ["run"],
      });
      assert.equal(esc.success, true, JSON.stringify(esc.success ? null : esc.errors));
      const ep = requireArchetypeFixture(esc.value.pose({ run: 2.5 }));
      assert.equal(nclose(ep.ports["upperLanding"]!.xyz[1], 4, 1e-4), true);
      const escWay = Escalator.way({
        lower: ["ground"],
        upper: ["mezzanine"],
        runs: "up",
      });
      assert.equal(escWay.id, "steps");

      // Moving walkway exposes run channel, landings, band, handrails and pallet sites.
      const walk = compiler.parts.prepare("walk", {
        ports: ["entryLanding", "exitLanding", "band", "leftHandrail", "rightHandrail", "pallet0"],
        controls: ["run"],
      });
      assert.equal(walk.success, true, JSON.stringify(walk.success ? null : walk.errors));
      const wp = requireArchetypeFixture(walk.value.pose({ run: 1.5 }));
      assert.equal(nclose(wp.ports["band"]!.xyz[2], 6, 1e-4), true);

      // Drawbridge raises toe/corners when leaf rotates; Drawbridge.way stays intact.
      const bridge = compiler.parts.prepare("bridge", {
        ports: ["top", "heel", "toe", "leftCorner", "rightCorner"],
        controls: ["leaf"],
      });
      assert.equal(bridge.success, true, JSON.stringify(bridge.success ? null : bridge.errors));
      const b0 = requireArchetypeFixture(bridge.value.pose({ leaf: 0 }));
      const b1 = requireArchetypeFixture(bridge.value.pose({ leaf: 60 }));
      assert.ok(b1.ports["toe"]!.xyz[1] > b0.ports["toe"]!.xyz[1] + 2);
      assert.equal(nclose(b1.ports["heel"]!.xyz[1], b0.ports["heel"]!.xyz[1], 1e-9), true);
      const bridgeWay = Drawbridge.way({
        from: ["gate"],
        to: ["bank"],
      });
      assert.equal(bridgeWay.id, "top");
    } finally {
      compiler.close();
    }
  });
});
