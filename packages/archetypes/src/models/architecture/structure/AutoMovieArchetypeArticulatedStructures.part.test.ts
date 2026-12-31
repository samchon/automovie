import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBellFrame } from "./AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBin } from "./AutoMovieArchetypeBin";
import { AutoMovieArchetypeLoadingTower } from "./AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeRoundabout } from "./AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSeesaw } from "./AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSwing } from "./AutoMovieArchetypeSwing";

describe("articulated structure and playground part families (AC32)", () => {
  test("preserves physics, sites, and joints while adding distinct high-detail geometry", () => {
    assertPartDualDetail({
      "bin-wheelie": AutoMovieArchetypeBin.part({ kind: "wheelieBin", model: "240L" }),
      "bin-dumpster": AutoMovieArchetypeBin.part({ kind: "dumpster", model: "2yd" }),
      bellFrame: AutoMovieArchetypeBellFrame.part(),
      loadingTower: AutoMovieArchetypeLoadingTower.part(),
      roundabout: AutoMovieArchetypeRoundabout.part(),
      seesaw: AutoMovieArchetypeSeesaw.part(),
      swing: AutoMovieArchetypeSwing.part(),
    });
  });

  test("articulates bin lids and rolling wheels, nested bell/clapper and wheeled loading tower", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const replaced = compiler.parts.replace([
        AutoMovieArchetypePart.model("wheelie", AutoMovieArchetypePart.use(AutoMovieArchetypeBin.part({ kind: "wheelieBin", model: "360L" }))),
        AutoMovieArchetypePart.model("dumpster", AutoMovieArchetypePart.use(AutoMovieArchetypeBin.part({ kind: "dumpster", model: "3yd" }))),
        AutoMovieArchetypePart.model("bell", AutoMovieArchetypePart.use(AutoMovieArchetypeBellFrame.part())),
        AutoMovieArchetypePart.model("tower", AutoMovieArchetypePart.use(AutoMovieArchetypeLoadingTower.part())),
      ]);
      assert.equal(
        replaced.success,
        true,
        JSON.stringify(replaced.success ? null : replaced.errors),
      );

      // Wheelie bin: lid hinges, endless rolling wheels spin, grip/face/mouth sites exposed.
      const wheelie = compiler.parts.prepare("wheelie", {
        ports: ["face", "mouth", "grip"],
        controls: ["lid", "wheel-left", "wheel-right"],
      });
      assert.equal(wheelie.success, true, JSON.stringify(wheelie.success ? null : wheelie.errors));
      assert.ok(
        requireArchetypeFixture(wheelie.value.pose({ lid: 90, "wheel-left": 180, "wheel-right": 180 })).ports["grip"] !== undefined,
      );

      // Dumpster: lid hinges and fork pockets exposed.
      const dumpster = compiler.parts.prepare("dumpster", {
        ports: ["face", "mouth", "pocket-left", "pocket-right"],
        controls: ["lid"],
      });
      assert.equal(dumpster.success, true, JSON.stringify(dumpster.success ? null : dumpster.errors));
      const dp = requireArchetypeFixture(dumpster.value.pose({ lid: 120 }));
      assert.ok(dp.ports["pocket-left"]!.xyz[0] > 0);
      assert.ok(dp.ports["pocket-right"]!.xyz[0] < 0);

      // Bell frame: nested bell and clapper hinges move riding lip site.
      const bell = compiler.parts.prepare("bell", {
        ports: ["step", "lip"],
        controls: ["bell", "clapper"],
      });
      assert.equal(bell.success, true, JSON.stringify(bell.success ? null : bell.errors));
      const b0 = requireArchetypeFixture(bell.value.pose({ bell: 0, clapper: 0 }));
      const b1 = requireArchetypeFixture(bell.value.pose({ bell: 30, clapper: -15 }));
      assert.ok(Math.abs(b1.ports["lip"]!.xyz[2] - b0.ports["lip"]!.xyz[2]) > 0.1);
      assert.equal(nclose(b1.ports["step"]!.xyz[1], b0.ports["step"]!.xyz[1], 1e-9), true);

      // Loading tower: four rolling wheels and boarding/platform/gangway/door sites.
      const tower = compiler.parts.prepare("tower", {
        ports: ["boarding", "platform", "gangway", "door"],
        controls: [
          "left-rear-wheel",
          "left-front-wheel",
          "right-rear-wheel",
          "right-front-wheel",
        ],
      });
      assert.equal(tower.success, true, JSON.stringify(tower.success ? null : tower.errors));
      const tp = requireArchetypeFixture(
        tower.value.pose({
          "left-rear-wheel": 90,
          "left-front-wheel": 90,
          "right-rear-wheel": 90,
          "right-front-wheel": 90,
        }),
      );
      assert.equal(nclose(tp.ports["platform"]!.xyz[1], 2.7, 1e-4), true);
      assert.equal(nclose(tp.ports["boarding"]!.xyz[1], 0.35, 1e-4), true);
    } finally {
      compiler.close();
    }
  });

  test("rejects a bin model belonging to the other container kind", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [id, part] of [
        ["bad-wheelie", AutoMovieArchetypeBin.part({ kind: "wheelieBin", model: "2yd" })],
        ["bad-dumpster", AutoMovieArchetypeBin.part({ kind: "dumpster", model: "240L" })],
      ] as const) {
        assert.equal(compiler.parts.replace([AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part))]).success, true);
        const prepared = compiler.parts.prepare(id, { ports: [], controls: [] });
        assert.equal(prepared.success, false, `${id} should reject wrong-kind model`);
        assert.ok(
          prepared.errors.some((error) => "segments" in error && error.segments.includes("model")),
          `${id}: ${JSON.stringify(prepared.errors)}`,
        );
      }
    } finally {
      compiler.close();
    }
  });

  test("honours custom bin dimensions, mass, lid travel limits, and colors", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const wheelieColors = { body: "#114422", wheel: "#222233" };
      const dumpsterColors = { body: "#334455", lid: "#111122" };
      const replaced = compiler.parts.replace([
        AutoMovieArchetypePart.model(
          "custom-wheelie",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeBin.part({
              kind: "wheelieBin",
              model: "240L",
              width: 0.72,
              height: 1.12,
              top: 1.2,
              mass: 19,
              lidTravel: 120,
              colors: wheelieColors,
            }),
          ),
        ),
        AutoMovieArchetypePart.model(
          "custom-dumpster",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeBin.part({
              kind: "dumpster",
              model: "2yd",
              width: 2.3,
              mass: 260,
              lidTravel: 150,
              colors: dumpsterColors,
            }),
          ),
        ),
      ]);
      assert.equal(replaced.success, true, JSON.stringify(replaced.success ? null : replaced.errors));

      const wProps = requireArchetypeFixture(
        compiler.model.product({ type: "reference", target: "part-model", id: "custom-wheelie" }, { type: "properties" }),
      );
      assert.ok(wProps !== null);
      assert.equal(nclose(wProps.mass, 19, 1e-4), true);
      const wExtent = requireArchetypeFixture(
        compiler.model.product({ type: "reference", target: "part-model", id: "custom-wheelie" }, { type: "restExtent" }),
      );
      assert.equal(nclose(wExtent.max.x - wExtent.min.x, 0.72, 1e-4), true);
      assert.equal(nclose(wExtent.max.y - wExtent.min.y, 1.2, 1e-4), true);
      const wScene = requireArchetypeFixture(
        compiler.model.product({ type: "reference", target: "part-model", id: "custom-wheelie" }, { type: "scene" }),
      );
      const wHex = new Set(wScene.materials.map(({ baseColor }) => baseColor.hex));
      assert.ok(wHex.has(wheelieColors.body) && wHex.has(wheelieColors.wheel));

      const wheelie = requireArchetypeFixture(
        compiler.parts.prepare("custom-wheelie", { ports: ["mouth"], controls: ["lid"] }),
      );
      assert.equal(wheelie.pose({ lid: 120 }).success, true);
      assert.equal(wheelie.pose({ lid: 121 }).success, false);
      assert.equal(wheelie.pose({ lid: -1 }).success, false);

      const dProps = requireArchetypeFixture(
        compiler.model.product({ type: "reference", target: "part-model", id: "custom-dumpster" }, { type: "properties" }),
      );
      assert.ok(dProps !== null);
      assert.equal(nclose(dProps.mass, 260, 1e-4), true);
      const dScene = requireArchetypeFixture(
        compiler.model.product({ type: "reference", target: "part-model", id: "custom-dumpster" }, { type: "scene" }),
      );
      const dHex = new Set(dScene.materials.map(({ baseColor }) => baseColor.hex));
      assert.ok(dHex.has(dumpsterColors.body) && dHex.has(dumpsterColors.lid));
      const dumpster = requireArchetypeFixture(
        compiler.parts.prepare("custom-dumpster", { ports: ["face"], controls: ["lid"] }),
      );
      assert.equal(dumpster.pose({ lid: 150 }).success, true);
      assert.equal(dumpster.pose({ lid: 151 }).success, false);
    } finally {
      compiler.close();
    }
  });

  test("honours custom loading tower sizes, mass, colors and wheel rotation", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const colors = { timber: "#664422", floor: "#775533", trim: "#553311", hub: "#333344" };
      const replaced = compiler.parts.replace([
        AutoMovieArchetypePart.model(
          "custom-tower",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeLoadingTower.part({
              width: 2.6,
              platformHeight: 3.1,
              boardingHeight: 0.45,
              wheelRadius: 0.5,
              mass: 280,
              colors,
            }),
          ),
        ),
      ]);
      assert.equal(replaced.success, true, JSON.stringify(replaced.success ? null : replaced.errors));
      const props = requireArchetypeFixture(
        compiler.model.product({ type: "reference", target: "part-model", id: "custom-tower" }, { type: "properties" }),
      );
      assert.ok(props !== null);
      assert.equal(nclose(props.mass, 280, 1e-4), true);
      const scene = requireArchetypeFixture(
        compiler.model.product({ type: "reference", target: "part-model", id: "custom-tower" }, { type: "scene" }),
      );
      const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
      for (const hex of Object.values(colors)) assert.ok(hexes.has(hex), `missing color ${hex}`);

      const tower = requireArchetypeFixture(
        compiler.parts.prepare("custom-tower", {
          ports: ["boarding", "platform"],
          controls: ["left-front-wheel"],
        }),
      );
      const posed = requireArchetypeFixture(tower.pose({ "left-front-wheel": 90 }));
      assert.equal(nclose(posed.ports["platform"]!.xyz[1], 3.1, 1e-4), true);
      assert.equal(nclose(posed.ports["boarding"]!.xyz[1], 0.45, 1e-4), true);
      assert.equal(nclose(posed.values["left-front-wheel"]!, 90, 1e-6), true);
      const joints = requireArchetypeFixture(
        compiler.model.product({ type: "reference", target: "part-model", id: "custom-tower" }, { type: "joints" }),
      );
      assert.ok(
        joints.some((j) => j.id.includes("left-front-wheel") && j.kind === "hinge"),
        "expected left-front-wheel hinge joint",
      );
    } finally {
      compiler.close();
    }
  });

  test("articulates roundabout endless disc, seesaw rocking beam and playground swing", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const replaced = compiler.parts.replace([
        AutoMovieArchetypePart.model("roundabout", AutoMovieArchetypePart.use(AutoMovieArchetypeRoundabout.part({ bars: 4 }))),
        AutoMovieArchetypePart.model("seesaw", AutoMovieArchetypePart.use(AutoMovieArchetypeSeesaw.part())),
        AutoMovieArchetypePart.model("swing", AutoMovieArchetypePart.use(AutoMovieArchetypeSwing.part())),
      ]);
      assert.equal(
        replaced.success,
        true,
        JSON.stringify(replaced.success ? null : replaced.errors),
      );

      // Roundabout rotates bar0 around +Y on endless disc hinge.
      const rb = compiler.parts.prepare("roundabout", {
        ports: ["platform", "bar0", "bar1", "bar2", "bar3"],
        controls: ["disc"],
      });
      assert.equal(rb.success, true, JSON.stringify(rb.success ? null : rb.errors));
      const rb0 = requireArchetypeFixture(rb.value.pose({ disc: 0 }));
      const rb90 = requireArchetypeFixture(rb.value.pose({ disc: 90 }));
      assert.equal(nclose(rb90.ports["bar0"]!.xyz[0], rb0.ports["bar0"]!.xyz[2], 1e-4), true);

      // Seesaw lowers frontSeat and raises rearSeat on positive beam tilt.
      const ss = compiler.parts.prepare("seesaw", {
        ports: [
          "frontSeat",
          "rearSeat",
          "frontLeftGrip",
          "frontRightGrip",
          "rearLeftGrip",
          "rearRightGrip",
        ],
        controls: ["beam"],
      });
      assert.equal(ss.success, true, JSON.stringify(ss.success ? null : ss.errors));
      const ss0 = requireArchetypeFixture(ss.value.pose({ beam: 0 }));
      const ss1 = requireArchetypeFixture(ss.value.pose({ beam: 12 }));
      assert.ok(ss1.ports["frontSeat"]!.xyz[1] < ss0.ports["frontSeat"]!.xyz[1]);
      assert.ok(ss1.ports["rearSeat"]!.xyz[1] > ss0.ports["rearSeat"]!.xyz[1]);

      // Swing arcs seat and chain holds back toward -Z on positive swing angle.
      const sw = compiler.parts.prepare("swing", {
        ports: ["seat", "leftChain", "rightChain"],
        controls: ["swing"],
      });
      assert.equal(sw.success, true, JSON.stringify(sw.success ? null : sw.errors));
      const sw0 = requireArchetypeFixture(sw.value.pose({ swing: 0 }));
      const sw1 = requireArchetypeFixture(sw.value.pose({ swing: 45 }));
      assert.ok(sw1.ports["seat"]!.xyz[2] < sw0.ports["seat"]!.xyz[2] - 1.0);
      assert.ok(sw1.ports["seat"]!.xyz[1] > sw0.ports["seat"]!.xyz[1] + 0.4);
    } finally {
      compiler.close();
    }
  });
});
