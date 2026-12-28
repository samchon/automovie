import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCellFront as CellFront } from "./AutoMovieArchetypeCellFront";
import { AutoMovieArchetypeDoor as Door } from "./AutoMovieArchetypeDoor";
import { AutoMovieArchetypeGate as Gate } from "./AutoMovieArchetypeGate";
import { AutoMovieArchetypeHatch as Hatch } from "./AutoMovieArchetypeHatch";
import { AutoMovieArchetypeSaloonDoor as SaloonDoor } from "./AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetypeSectionalDoor as SectionalDoor } from "./AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeWall as Wall } from "./AutoMovieArchetypeWall";
import { AutoMovieArchetypeWindow as Window } from "./AutoMovieArchetypeWindow";

describe("building opening and wall part families (AC32)", () => {
  test("preserves physics, sites, and joints while adding distinct high-detail geometry", () => {
    assertPartDualDetail({
      saloonDoor: SaloonDoor.part({ size: "32in" }),
      "door-lever": Door.part({ kind: "hinged", hinge: "right", hardware: "lever" }),
      "door-lever-deadbolt": Door.part({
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
      "door-knob": Door.part({ kind: "hinged", hinge: "right", hardware: "knob" }),
      "door-plate": Door.part({ kind: "hinged", hinge: "right", hardware: "plate" }),
      "door-sliding": Door.part({ kind: "sliding", hinge: "right" }),
      "window-casement": Window.part({ kind: "casement", sillHeight: 0.914 }),
      "window-hung": Window.part({ kind: "hung", sillHeight: 0.914 }),
      "window-sliding-hole": Window.part({ kind: "sliding" }),
      hatch: Hatch.part(),
      sectionalDoor: SectionalDoor.part(),
      "gate-turnstile": Gate.part({ kind: "turnstile", lane: "508" }),
      "gate-speedGate": Gate.part({ kind: "speedGate", lane: "615" }),
      cellFront: CellFront.part(),
      "wall-full": Wall.part({ kind: "full" }),
      "wall-low": Wall.part({ kind: "low" }),
      "wall-breach": Wall.part({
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
        A.model("saloon", A.use(SaloonDoor.part({ size: "36in", mass: 9.5 }))),
        A.model(
          "door-lock",
          A.use(
            Door.part({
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
        A.model("door-slide", A.use(Door.part({ kind: "sliding", hinge: "left", mass: 32 }))),
        A.model(
          "win-hung",
          A.use(Window.part({ kind: "hung", sillHeight: 0.9, travel: 0.4, mass: 42 })),
        ),
        A.model("roof-hatch", A.use(Hatch.part({ mass: 68 }))),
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
        A.model("sectional", A.use(SectionalDoor.part())),
        A.model("turnstile", A.use(Gate.part({ kind: "turnstile", lane: "508" }))),
        A.model("speed", A.use(Gate.part({ kind: "speedGate", lane: "915" }))),
        A.model("cell", A.use(CellFront.part({ width: 0.9, mass: 7.5 }))),
        A.model("low-wall", A.use(Wall.part({ kind: "low" }))),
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
          A.model("bad-door", A.use(Door.part({ width: -0.5 }))),
          A.model("bad-win", A.use(Window.part({ kind: "casement", swing: 250 }))),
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
});
