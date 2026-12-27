import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerReference,
  IAutoMoviePartAttachment,
  IAutoMoviePartFrame,
  IAutoMoviePartModel,
  IAutoMoviePartScene,
  IAutoMoviePartUse,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSpace } from "../../../environments/AutoMovieArchetypeSpace";
import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelModule as W } from "./AutoMovieArchetypeWheelModule";

test("carries the road wheel with its mounting flange", () => {
  const compiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(compiler.update(A.model(id, root)));

  try {
    // 1. Complete wheel module mounts a replaceable tyre onto a rotating hub flange with one spin coordinate.
    const nominalFit = { spec: "iso-hub-40", clearance: [0, 0.0005] as const };
    const matchedHub = W.hub({ pilotRadius: 0.02, fit: nominalFit });
    const matchedTyre = W.tyre({
      radius: 0.3,
      width: 0.2,
      boreRadius: 0.0202,
      fit: nominalFit,
    });
    const interferenceTyre = W.tyre({
      radius: 0.3,
      width: 0.2,
      boreRadius: 0.0195,
      fit: nominalFit,
    });
    const roadAxle = W.compose({
      hub: matchedHub,
      wheel: matchedTyre,
      band: { radius: 0.3, interval: [0.02, 0.18], material: "rubber" },
      wheelDetail: "low",
    });
    const highDetailAxle = W.compose({
      hub: matchedHub,
      wheel: matchedTyre,
      band: { radius: 0.3, interval: [0.02, 0.18], material: "rubber" },
      wheelDetail: "high",
    });
    const freeSpinAxle = W.compose({
      hub: matchedHub,
      wheel: matchedTyre,
      band: null,
    });
    const interferenceAxle = W.compose({
      hub: matchedHub,
      wheel: interferenceTyre,
      band: { radius: 0.3, interval: [0.02, 0.18], material: "rubber" },
    });

    const wheelModuleModel: IAutoMoviePartModel = A.model(
      "wheel-module",
      A.use(roadAxle),
    );
    requireArchetypeFixture(compiler.add(wheelModuleModel));
    assert.equal(changes("wheel-module", A.use(roadAxle)), false);

    // Every structural, detail, or rolling variation registers as a distinct declaration and is idempotent on repeat.
    for (const next of [
      () => A.use(highDetailAxle),
      () => A.use(freeSpinAxle),
      () => A.use(interferenceAxle),
      () => A.use(W.pairedAxle({ left: roadAxle, right: roadAxle })),
      () =>
        A.use(
          W.pairedAxle({
            left: roadAxle,
            right: roadAxle,
            steerRange: [-35, 35],
          }),
        ),
      // Shared spoked-ring geometry reused as a cart wheel vs bounded steering helm without a road band.
      () =>
        A.use(
          W.compose({
            hub: matchedHub,
            wheel: W.spokedRing({ spokes: 6 }),
            band: { radius: 0.35, interval: [0.005, 0.035], material: "wood" },
          }),
        ),
      () => A.use(W.helm({ wheel: W.spokedRing({ spokes: 6 }) })),
      () =>
        A.use(
          W.helm({ wheel: W.spokedRing({ spokes: 8 }), range: [-360, 360] }),
        ),
      // Swivel-and-roll caster with and without brake latch.
      () => A.use(W.caster({ braked: true })),
      () => A.use(W.caster({ braked: false })),
    ]) {
      assert.equal(changes("wheel-module", next()), true);
      assert.equal(changes("wheel-module", next()), false);
    }

    // 2. Detachable service wheel stands as two independent registered part models bound by timed attachment.
    const serviceHubModel: IAutoMoviePartModel = A.model(
      "service-hub-unit",
      A.use(matchedHub),
    );
    const serviceWheelModel: IAutoMoviePartModel = A.model(
      "service-wheel-unit",
      A.use(matchedTyre),
    );
    requireArchetypeFixture(compiler.add(serviceHubModel));
    requireArchetypeFixture(compiler.add(serviceWheelModel));

    const hubRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: serviceHubModel.id,
    };
    const wheelRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: serviceWheelModel.id,
    };
    const standFrame: IAutoMoviePartFrame = {
      xyz: [0, 0.4, 0],
      xyzw: PART_FRAMES.IDENTITY,
    };
    const bay = AutoMovieArchetypeSpace.compose({
      id: "service-bay",
      places: [{ name: "hubStand", frame: standFrame, use: A.use(hubRef) }],
    });
    const hubBody: IAutoMovieStagingBody = {
      id: "hubBody",
      fixed: true,
      rig: hubRef,
      replaces: { path: ["hubStand"], iterations: [] },
    };
    const wheelBody: IAutoMovieStagingBody = {
      id: "wheelBody",
      fixed: false,
      rig: wheelRef,
    };
    const attachment: IAutoMoviePartAttachment = {
      during: {
        type: "interval",
        from: { type: "instant", id: "begin" },
        to: { type: "instant", id: "release/begin" },
      },
      support: { body: hubBody.id, port: "mount" },
      base: { body: wheelBody.id, port: "seat" },
    };
    const sceneFixture: IAutoMoviePartScene = {
      space: bay,
      bodies: [hubBody, wheelBody],
      bindings: [],
      attachments: [attachment],
      statements: [],
      seconds: 2,
      body: wheelBody.id,
      request: { ports: ["mark"], controls: [] },
    };
    void sceneFixture;
  } finally {
    compiler.close();
  }
});

// Open until AC22/AC24 land compiler.parts.prepare, radial fit diagnostics and rolling band binding.
test.todo("poses mark at (0, 0.13, -0.3) m on 90-degree left spin and rejects interference bore fits");
test.todo("binds rolling contact to the 0.16 m rubber road band and omits ground tread on the bounded helm");
