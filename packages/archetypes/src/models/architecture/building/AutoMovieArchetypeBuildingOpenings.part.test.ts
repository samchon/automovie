import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCellFront } from "./AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeDoor } from "./AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate } from "./AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch } from "./AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor } from "./AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSectionalDoor } from "./AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeWall } from "./AutoMovieArchetypeWall";
import { AutoMovieArchetypeWindow } from "./AutoMovieArchetypeWindow";

describe("building opening and wall part families (AC32)", () => {
  test("preserves physics, sites, and joints while adding distinct high-detail geometry", () => {
    assertPartDualDetail({
      saloonDoor: AutoMovieArchetypeSaloonDoor.part({ size: "32in" }),
      "door-lever": AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "right", hardware: "lever" }),
      "door-lever-deadbolt": AutoMovieArchetypeDoor.part({
        kind: "hinged",
        hinge: "left",
        hardware: "lever",
        deadbolt: {
          rise: 0.14,
          cylinderDiameter: 0.032,
          cylinderProjection: 0.012,
          thumbturnLength: 0.045,
          turn: 90,
        },
      }),
      "door-knob": AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "right", hardware: "knob" }),
      "door-plate": AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "right", hardware: "plate" }),
      "door-sliding": AutoMovieArchetypeDoor.part({ kind: "sliding", hinge: "right" }),
      "window-casement": AutoMovieArchetypeWindow.part({ kind: "casement", sillHeight: 0.914 }),
      "window-hung": AutoMovieArchetypeWindow.part({ kind: "hung", sillHeight: 0.914 }),
      "window-sliding-hole": AutoMovieArchetypeWindow.part({ kind: "sliding" }),
      hatch: AutoMovieArchetypeHatch.part(),
      sectionalDoor: AutoMovieArchetypeSectionalDoor.part(),
      "gate-turnstile": AutoMovieArchetypeGate.part({ kind: "turnstile", lane: "508" }),
      "gate-speedGate": AutoMovieArchetypeGate.part({ kind: "speedGate", lane: "615" }),
      cellFront: AutoMovieArchetypeCellFront.part(),
      "wall-full": AutoMovieArchetypeWall.part({ kind: "full" }),
      "wall-low": AutoMovieArchetypeWall.part({ kind: "low" }),
      "wall-breach": AutoMovieArchetypeWall.part({
        kind: "full",
        length: 1.6,
        height: 1.0,
        thickness: 0.2,
        mass: 400,
        breach: { centre: 0, bottom: 0.2, width: 0.6, height: 0.4 },
        fractureEnergy: 1200,
      }),
    });
  });

  test("articulates saloon doors, hinged doors with coupled latch/deadbolt, windows and hatch", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const models = [
        AutoMovieArchetypePart.model("saloon", AutoMovieArchetypePart.use(AutoMovieArchetypeSaloonDoor.part({ size: "36in", mass: 9.5 }))),
        AutoMovieArchetypePart.model(
          "door-lock",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeDoor.part({
              kind: "hinged",
              hinge: "right",
              hardware: "lever",
              mass: 38,
              deadbolt: {
                rise: 0.14,
                cylinderDiameter: 0.032,
                cylinderProjection: 0.012,
                thumbturnLength: 0.045,
                turn: 90,
              },
            }),
          ),
        ),
        AutoMovieArchetypePart.model("door-slide", AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part({ kind: "sliding", hinge: "left", mass: 32 }))),
        AutoMovieArchetypePart.model(
          "win-hung",
          AutoMovieArchetypePart.use(AutoMovieArchetypeWindow.part({ kind: "hung", sillHeight: 0.9, travel: 0.4, mass: 42 })),
        ),
        AutoMovieArchetypePart.model("roof-hatch", AutoMovieArchetypePart.use(AutoMovieArchetypeHatch.part({ mass: 68 }))),
      ];
      const replaced = compiler.parts.replace(models);
      assert.equal(
        replaced.success,
        true,
        JSON.stringify(replaced.success ? null : replaced.errors),
      );

      // Saloon doors: independent opposite-signed swing moves leftPush and rightPush separately.
      const saloon = compiler.parts.prepare("saloon", {
        ports: ["leftPush", "rightPush", "passage"],
        controls: ["leftLeaf", "rightLeaf"],
      });
      assert.equal(saloon.success, true, JSON.stringify(saloon.success ? null : saloon.errors));
      const s0 = requireArchetypeFixture(saloon.value.pose({ leftLeaf: 0, rightLeaf: 0 }));
      const s1 = requireArchetypeFixture(saloon.value.pose({ leftLeaf: 90, rightLeaf: -60 }));
      assert.ok(Math.abs(s1.ports["leftPush"]!.xyz[2] - s0.ports["leftPush"]!.xyz[2]) > 0.2);
      assert.ok(Math.abs(s1.ports["rightPush"]!.xyz[2] - s0.ports["rightPush"]!.xyz[2]) > 0.15);

      // Door with lever + deadbolt: latch/deadbolt sites and coupled joints compile and move.
      const door = compiler.parts.prepare("door-lock", {
        ports: ["aperture", "pull", "push", "knockPanel", "keyhole"],
        controls: ["hinge", "latch", "deadboltThumbturn"],
      });
      assert.equal(door.success, true, JSON.stringify(door.success ? null : door.errors));
      const d0 = requireArchetypeFixture(door.value.pose({ hinge: 0, latch: 0, deadboltThumbturn: 0 }));
      const d1 = requireArchetypeFixture(door.value.pose({ hinge: 60, latch: 30, deadboltThumbturn: 0 }));
      assert.ok(Math.abs(d1.ports["pull"]!.xyz[2] - d0.ports["pull"]!.xyz[2]) > 0.3);
      assert.ok(d0.ports["keyhole"] !== undefined);

      // Sliding door translates pull/push along hinge direction.
      const slide = compiler.parts.prepare("door-slide", {
        ports: ["aperture", "pull", "push", "knockPanel"],
        controls: ["slide"],
      });
      assert.equal(slide.success, true, JSON.stringify(slide.success ? null : slide.errors));
      const sl0 = requireArchetypeFixture(slide.value.pose({ slide: 0 }));
      const sl1 = requireArchetypeFixture(slide.value.pose({ slide: 0.4 }));
      assert.equal(nclose(sl1.ports["pull"]!.xyz[0] - sl0.ports["pull"]!.xyz[0], -0.4, 1e-4), true);

      // Hung window lifts grip vertically.
      const win = compiler.parts.prepare("win-hung", {
        ports: ["grip", "sillEdge", "aperture"],
        controls: ["sash"],
      });
      assert.equal(win.success, true, JSON.stringify(win.success ? null : win.errors));
      const w0 = requireArchetypeFixture(win.value.pose({ sash: 0 }));
      const w1 = requireArchetypeFixture(win.value.pose({ sash: 0.3 }));
      assert.equal(nclose(w1.ports["grip"]!.xyz[1] - w0.ports["grip"]!.xyz[1], 0.3, 1e-4), true);

      // Roof hatch raises underside push site when hinged open.
      const hatch = compiler.parts.prepare("roof-hatch", {
        ports: ["push", "mouth"],
        controls: ["hinge"],
      });
      assert.equal(hatch.success, true, JSON.stringify(hatch.success ? null : hatch.errors));
      const h0 = requireArchetypeFixture(hatch.value.pose({ hinge: 0 }));
      const h1 = requireArchetypeFixture(hatch.value.pose({ hinge: 60 }));
      assert.ok(h1.ports["push"]!.xyz[1] > h0.ports["push"]!.xyz[1] + 0.25);
    } finally {
      compiler.close();
    }
  });

  test("exposes sectional door lift, gate release controls, cell front bar sites and wall seat", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const models = [
        AutoMovieArchetypePart.model("sectional", AutoMovieArchetypePart.use(AutoMovieArchetypeSectionalDoor.part())),
        AutoMovieArchetypePart.model("turnstile", AutoMovieArchetypePart.use(AutoMovieArchetypeGate.part({ kind: "turnstile", lane: "508" }))),
        AutoMovieArchetypePart.model("speed", AutoMovieArchetypePart.use(AutoMovieArchetypeGate.part({ kind: "speedGate", lane: "915" }))),
        AutoMovieArchetypePart.model("cell", AutoMovieArchetypePart.use(AutoMovieArchetypeCellFront.part({ width: 0.9, mass: 7.5 }))),
        AutoMovieArchetypePart.model("low-wall", AutoMovieArchetypePart.use(AutoMovieArchetypeWall.part({ kind: "low" }))),
      ];
      const replaced = compiler.parts.replace(models);
      assert.equal(
        replaced.success,
        true,
        JSON.stringify(replaced.success ? null : replaced.errors),
      );

      // Sectional door lifts panels and grip0 upward.
      const sec = compiler.parts.prepare("sectional", {
        ports: ["grip0", "panel0", "panel3", "passage"],
        controls: ["lift"],
      });
      assert.equal(sec.success, true, JSON.stringify(sec.success ? null : sec.errors));
      const sc0 = requireArchetypeFixture(sec.value.pose({ lift: 0 }));
      const sc1 = requireArchetypeFixture(sec.value.pose({ lift: 0.5 }));
      assert.equal(nclose(sc1.ports["grip0"]!.xyz[1] - sc0.ports["grip0"]!.xyz[1], 0.5, 1e-4), true);

      // Turnstile exposes barrierArm + release and moves armBar when rotated.
      const turnstile = compiler.parts.prepare("turnstile", {
        ports: ["passage", "top", "armBar"],
        controls: ["barrierArm", "release"],
      });
      assert.equal(turnstile.success, true, JSON.stringify(turnstile.success ? null : turnstile.errors));
      const t0 = requireArchetypeFixture(turnstile.value.pose({ barrierArm: 0, release: 1 }));
      const t1 = requireArchetypeFixture(turnstile.value.pose({ barrierArm: 90, release: 1 }));
      assert.ok(Math.hypot(
        t1.ports["armBar"]!.xyz[0] - t0.ports["armBar"]!.xyz[0],
        t1.ports["armBar"]!.xyz[1] - t0.ports["armBar"]!.xyz[1],
        t1.ports["armBar"]!.xyz[2] - t0.ports["armBar"]!.xyz[2],
      ) > 0.15);

      // Speed gate exposes leftWing, rightWing and release.
      const speed = compiler.parts.prepare("speed", {
        ports: ["passage", "top"],
        controls: ["leftWing", "rightWing", "release"],
      });
      assert.equal(speed.success, true, JSON.stringify(speed.success ? null : speed.errors));
      assert.ok(
        requireArchetypeFixture(speed.value.pose({ leftWing: 60, rightWing: 60, release: 1 })).ports["passage"] !== undefined,
      );

      // Cell front exposes numbered bar grip sites across the cell width.
      const cell = compiler.parts.prepare("cell", {
        ports: ["bar1", "bar2", "bar3", "bar4"],
        controls: [],
      });
      assert.equal(cell.success, true, JSON.stringify(cell.success ? null : cell.errors));
      const c0 = requireArchetypeFixture(cell.value.pose({}));
      assert.ok(c0.ports["bar1"]!.xyz[0] < c0.ports["bar4"]!.xyz[0]);

      // Low wall exposes face, top and seat sites.
      const wall = compiler.parts.prepare("low-wall", {
        ports: ["face", "top", "seat"],
        controls: [],
      });
      assert.equal(wall.success, true, JSON.stringify(wall.success ? null : wall.errors));
      const wl = requireArchetypeFixture(wall.value.pose({}));
      assert.equal(nclose(wl.ports["top"]!.xyz[1], 0.8, 1e-4), true);
      assert.equal(nclose(wl.ports["seat"]!.xyz[1], 0.8, 1e-4), true);
    } finally {
      compiler.close();
    }
  });

  test("rejects invalid building opening parameters cleanly", () => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.equal(
        compiler.parts.replace([
          AutoMovieArchetypePart.model("bad-door", AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part({ width: -0.5 }))),
          AutoMovieArchetypePart.model("bad-win", AutoMovieArchetypePart.use(AutoMovieArchetypeWindow.part({ kind: "casement", swing: 250 }))),
        ]).success,
        true,
      );
      const badDoor = compiler.parts.prepare("bad-door", { ports: [], controls: [] });
      assert.equal(badDoor.success, false);

      const badWindow = compiler.parts.prepare("bad-win", { ports: [], controls: [] });
      assert.equal(badWindow.success, false);
    } finally {
      compiler.close();
    }
  });

  test("records opening force and honours door dimensions, nominal sizes, build and colors", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const customColors = {
        leaf: "#334455",
        frame: "#665544",
        metal: "#cccccc",
        bolt: "#998877",
        keyway: "#111111",
      } as const;
      const models = [
        AutoMovieArchetypePart.model(
          "door-custom-lever",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeDoor.part({
              kind: "hinged",
              hinge: "right",
              hardware: "lever",
              width: 1.0,
              height: 2.2,
              thickness: 0.05,
              backset: 0.08,
              force: 30,
              mass: 42,
              build: { jamb: 0.05, frame: 0.14, bar: 0.012 },
              colors: customColors,
              deadbolt: {
                rise: 0.15,
                cylinderDiameter: 0.032,
                cylinderProjection: 0.012,
                thumbturnLength: 0.045,
                turn: 90,
              },
            }),
          ),
        ),
        AutoMovieArchetypePart.model(
          "door-nominal",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeDoor.part({
              kind: "hinged",
              hinge: "right",
              hardware: "lever",
              nominalWidth: "2ft10in",
              nominalHeight: "7ft0in",
              nominalThickness: "1-3/8in",
              latchBackset: "2-3/8in",
              lever: "LON",
              force: 18,
            }),
          ),
        ),
        AutoMovieArchetypePart.model(
          "door-sliding-force",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeDoor.part({
              kind: "sliding",
              hinge: "right",
              width: 1.1,
              height: 2.1,
              thickness: 0.04,
              backset: 0.09,
              force: 15,
              build: { rest: 0.15, pull: { length: 0.3, clearance: 0.04, y: 1.0 } },
              colors: { leaf: "#223344", frame: "#443322", metal: "#dddddd" },
            }),
          ),
        ),
        AutoMovieArchetypePart.model("door-bad-force", AutoMovieArchetypePart.use(AutoMovieArchetypeDoor.part({ force: -5 }))),
      ];
      assert.equal(compiler.parts.replace(models).success, true);

      // Stated opening force is recorded on hinge (N·m) and slide (N), and negative force is rejected.
      const leverRig = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "door-custom-lever" },
          { type: "statedRig" },
        ),
      );
      assert.ok(leverRig !== null);
      const leverRow = leverRig.coordinates?.find((c) => c.coordinate.of.endsWith("hinge"));
      assert.ok(leverRow?.friction !== undefined);
      // ATH default grip = (4 + 9/16) in = 0.1158875 m; lever arm = 1.0 - (0.08 + 0.5 * 0.1158875).
      const expectedTorque = 30 * (1.0 - (0.08 + 0.5 * (4 + 9 / 16) * 0.0254));
      assert.equal(nclose(leverRow.friction, expectedTorque, 1e-4), true);

      const slideRig = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "door-sliding-force" },
          { type: "statedRig" },
        ),
      );
      assert.ok(slideRig !== null);
      const slideRow = slideRig.coordinates?.find((c) => c.coordinate.of.endsWith("slide"));
      assert.ok(slideRow?.friction !== undefined);
      assert.equal(nclose(slideRow.friction, 15, 1e-6), true);

      assert.equal(compiler.parts.prepare("door-bad-force", { ports: [], controls: [] }).success, false);

      // Custom width, height, thickness, build and colors visibly affect compiled geometry & materials.
      const customExtent = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "door-custom-lever" },
          { type: "restExtent" },
        ),
      );
      // Width 1.0 + 2 * jamb 0.05 = 1.10 m; height 2.2 + jamb 0.05 = 2.25 m.
      assert.equal(nclose(customExtent.max.x - customExtent.min.x, 1.1, 1e-4), true);
      assert.equal(nclose(customExtent.max.y - customExtent.min.y, 2.25, 1e-4), true);
      const customScene = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "door-custom-lever" },
          { type: "scene" },
        ),
      );
      const customColorsSet = new Set(customScene.materials.map(({ baseColor }) => baseColor.hex));
      for (const hex of Object.values(customColors))
        assert.ok(customColorsSet.has(hex), `missing color ${hex}`);

      // Nominal width/height/thickness, latchBackset and LON lever style propagate to compiled model.
      const nomExtent = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "door-nominal" },
          { type: "restExtent" },
        ),
      );
      const nomW = (2 * 12 + 10) * 0.0254;
      const nomH = 7 * 12 * 0.0254;
      assert.equal(nclose(nomExtent.max.x - nomExtent.min.x, nomW + 2 * AutoMovieArchetypeDoor.BUILD.jamb, 1e-4), true);
      assert.equal(nclose(nomExtent.max.y - nomExtent.min.y, nomH + AutoMovieArchetypeDoor.BUILD.jamb, 1e-4), true);
      const nomDoor = requireArchetypeFixture(
        compiler.parts.prepare("door-nominal", { ports: ["pull"], controls: [] }),
      );
      const nomPull = requireArchetypeFixture(nomDoor.pose({})).ports["pull"]!;
      const lonProjection = (3 + 1 / 8) * 0.0254;
      const nomHalfT = 0.5 * (1 + 3 / 8) * 0.0254;
      assert.equal(nclose(nomPull.xyz[2], nomHalfT + lonProjection, 1e-4), true);
    } finally {
      compiler.close();
    }
  });

  test("rejects a gate lane belonging to the other kind", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [id, part] of [
        ["bad-turnstile-lane", AutoMovieArchetypeGate.part({ kind: "turnstile", lane: "915" })],
        ["bad-speed-lane", AutoMovieArchetypeGate.part({ kind: "speedGate", lane: "508" })],
      ] as const) {
        assert.equal(compiler.parts.replace([AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part))]).success, true);
        const prepared = compiler.parts.prepare(id, { ports: [], controls: [] });
        assert.equal(prepared.success, false, `${id} should reject wrong-kind lane`);
        assert.ok(
          prepared.errors.some((error) => "segments" in error && error.segments.includes("lane")),
          `${id}: ${JSON.stringify(prepared.errors)}`,
        );
      }
    } finally {
      compiler.close();
    }
  });

  test("honours gate dimensions, specimen sizes, build, colors and polar tripod rotation", () => {
    const compiler = new AutoMovieCompiler();
    try {
      const models = [
        AutoMovieArchetypePart.model(
          "turnstile-specimen",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeGate.part({
              kind: "turnstile",
              sizes: "specimen",
              passage: 0.6,
              width: 0.24,
              height: 1.05,
              length: 0.8,
              barrier: 0.88,
              reach: 0.46,
              arm: 0.036,
              mass: 72,
              build: { hub: { reach: 0.07, radius: 0.05, turn: 360 } },
              colors: { cabinet: "#304050", metal: "#d0d4d8" },
            }),
          ),
        ),
        AutoMovieArchetypePart.model(
          "speed-custom",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeGate.part({
              kind: "speedGate",
              sizes: "specimen",
              passage: 0.8,
              width: 0.22,
              height: 1.1,
              length: 1.2,
              barrier: 0.95,
              wing: 0.024,
              mass: 165,
              build: { wing: { foot: 0.18, post: 0.035, gap: 0.012, swing: 80 } },
              colors: { cabinet: "#253545", metal: "#c0c4c8", wing: "#99ccff" },
            }),
          ),
        ),
      ];
      assert.equal(compiler.parts.replace(models).success, true);

      // Turnstile cabinet, mass, colors and polar tripod rotation (120° / 240° / 360° about 45° hub).
      const tsExtent = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "turnstile-specimen" },
          { type: "restExtent" },
        ),
      );
      assert.equal(nclose(tsExtent.max.y, 1.05, 1e-4), true);
      assert.equal(nclose(tsExtent.min.x, -(0.3 + 0.24), 1e-4), true);
      assert.equal(nclose(tsExtent.max.z - tsExtent.min.z, 0.8, 1e-4), true);
      const tsScene = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "turnstile-specimen" },
          { type: "scene" },
        ),
      );
      assert.equal(nclose(tsScene.body!.mass, 72, 1e-6), true);
      const tsColors = new Set(tsScene.materials.map(({ baseColor }) => baseColor.hex));
      assert.ok(tsColors.has("#304050") && tsColors.has("#d0d4d8"));

      const ts = requireArchetypeFixture(
        compiler.parts.prepare("turnstile-specimen", {
          ports: ["armBar", "top", "passage"],
          controls: ["barrierArm", "release"],
        }),
      );
      const p0 = requireArchetypeFixture(ts.pose({ barrierArm: 0, release: 1 }));
      const p120 = requireArchetypeFixture(ts.pose({ barrierArm: 120, release: 1 }));
      const p240 = requireArchetypeFixture(ts.pose({ barrierArm: 240, release: 1 }));
      const p360 = requireArchetypeFixture(ts.pose({ barrierArm: 360, release: 1 }));
      const armLen = 0.46 - 0.07;
      const headX = -0.3 + 0.07;
      assert.equal(nclose(p0.ports["armBar"]!.xyz[0], headX + 0.75 * armLen, 1e-4), true);
      assert.equal(nclose(p0.ports["armBar"]!.xyz[1], 0.88, 1e-4), true);
      assert.equal(nclose(p0.ports["armBar"]!.xyz[2], 0, 1e-4), true);
      assert.equal(nclose(p120.ports["armBar"]!.xyz[0], headX + 0.75 * armLen * 0.25, 1e-4), true);
      assert.equal(nclose(p120.ports["armBar"]!.xyz[1], 0.88 - 0.75 * armLen * 0.75, 1e-4), true);
      assert.equal(nclose(p120.ports["armBar"]!.xyz[2], 0.75 * armLen * Math.sqrt(3 / 8), 1e-4), true);
      assert.equal(nclose(p240.ports["armBar"]!.xyz[2], -0.75 * armLen * Math.sqrt(3 / 8), 1e-4), true);
      assert.equal(nclose(p360.ports["armBar"]!.xyz[0], p0.ports["armBar"]!.xyz[0], 1e-4), true);
      assert.equal(nclose(p0.ports["top"]!.xyz[1], 1.05, 1e-4), true);

      // Speed gate cabinets, mass, colors and build.wing.swing limit.
      const sgExtent = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "speed-custom" },
          { type: "restExtent" },
        ),
      );
      assert.equal(nclose(sgExtent.max.x - sgExtent.min.x, 0.8 + 2 * 0.22, 1e-4), true);
      assert.equal(nclose(sgExtent.max.y, 1.1, 1e-4), true);
      const sgScene = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "speed-custom" },
          { type: "scene" },
        ),
      );
      assert.equal(nclose(sgScene.body!.mass, 165, 1e-6), true);
      const sgColors = new Set(sgScene.materials.map(({ baseColor }) => baseColor.hex));
      assert.ok(sgColors.has("#253545") && sgColors.has("#c0c4c8") && sgColors.has("#99ccff"));
      const sg = requireArchetypeFixture(
        compiler.parts.prepare("speed-custom", {
          ports: ["passage"],
          controls: ["leftWing", "rightWing", "release"],
        }),
      );
      assert.equal(sg.pose({ leftWing: 80, rightWing: -80, release: 1 }).success, true);
      assert.equal(sg.pose({ leftWing: 85, rightWing: 0, release: 1 }).success, false);
    } finally {
      compiler.close();
    }
  });
});
