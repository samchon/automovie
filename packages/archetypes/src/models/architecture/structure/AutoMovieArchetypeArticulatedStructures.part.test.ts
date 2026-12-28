import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBellFrame as BellFrame } from "./AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBin as Bin } from "./AutoMovieArchetypeBin";
import { AutoMovieArchetypeLoadingTower as LoadingTower } from "./AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeRoundabout as Roundabout } from "./AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSeesaw as Seesaw } from "./AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSwing as Swing } from "./AutoMovieArchetypeSwing";

describe("articulated structure and playground part families (AC32)", () => {
  test("preserves physics, sites, and joints while adding distinct high-detail geometry", () => {
    assertPartDualDetail({
      "bin-wheelie": Bin.part({ kind: "wheelieBin", model: "240L" }),
      "bin-dumpster": Bin.part({ kind: "dumpster", model: "2yd" }),
      bellFrame: BellFrame.part(),
      loadingTower: LoadingTower.part(),
      roundabout: Roundabout.part(),
      seesaw: Seesaw.part(),
      swing: Swing.part(),
    });
  });

  test("articulates bin lids and rolling wheels, nested bell/clapper and wheeled loading tower", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const replaced = compiler.parts.replace([
        A.model("wheelie", A.use(Bin.part({ kind: "wheelieBin", model: "360L" }))),
        A.model("dumpster", A.use(Bin.part({ kind: "dumpster", model: "3yd" }))),
        A.model("bell", A.use(BellFrame.part())),
        A.model("tower", A.use(LoadingTower.part())),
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

  test("articulates roundabout endless disc, seesaw rocking beam and playground swing", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const replaced = compiler.parts.replace([
        A.model("roundabout", A.use(Roundabout.part({ bars: 4 }))),
        A.model("seesaw", A.use(Seesaw.part())),
        A.model("swing", A.use(Swing.part())),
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
