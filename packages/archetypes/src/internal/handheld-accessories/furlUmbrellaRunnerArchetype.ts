import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieAffordanceCoupling, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeUmbrellaRunner } from "../../props/AutoMovieArchetypeUmbrellaRunner";

/** Add the runner and the furled ribs to a closed umbrella. */
export function furlUmbrellaRunnerArchetype<Id extends string, D extends string>(
  builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeUmbrellaRunner.Affordance | Id, D>,
  length: number,
  canopy: number,
): void {
  const rib: number = canopy / 2 / Math.sin((AutoMovieArchetypeUmbrellaRunner.OPEN * Math.PI) / 180);
  function below(phi: number): number {
    const a: number = AutoMovieArchetypeUmbrellaRunner.STRETCHER_AT * rib;
    const k: number = AutoMovieArchetypeUmbrellaRunner.STRETCHER * rib;
    const s: number = a * Math.sin((phi * Math.PI) / 180);
    return a * Math.cos((phi * Math.PI) / 180) + Math.sqrt(k * k - s * s);
  }
  const furled: number = below(0);
  const angles: number[] = [];
  for (let phi: number = 0; phi < AutoMovieArchetypeUmbrellaRunner.OPEN; phi += AutoMovieArchetypeUmbrellaRunner.STEP) angles.push(phi);
  angles.push(AutoMovieArchetypeUmbrellaRunner.OPEN);
  const table: IAutoMovieAffordanceCoupling.IPoint[] = angles.map(
    (phi: number): IAutoMovieAffordanceCoupling.IPoint => ({
      leader: furled - below(phi),
      follower: phi,
    }),
  );
  const travel: number = furled - below(AutoMovieArchetypeUmbrellaRunner.OPEN);
  const notch: number = length;
  builder.rod(
    "runner",
    0.012,
    AutoMovieEngineVector3.create(0, notch - furled - 0.015, 0),
    AutoMovieEngineVector3.create(0, notch - furled + 0.015, 0),
    { color: "#2c2f33" },
  );
  builder.affordance({
    id: "runner",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, notch - furled, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    travel,
    parts: ["runner"],
  });
  for (let i: number = 0; i < AutoMovieArchetypeUmbrellaRunner.RIBS; ++i) {
    const theta: number = (2 * Math.PI * i) / AutoMovieArchetypeUmbrellaRunner.RIBS;
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      Math.sin(theta),
      0,
      Math.cos(theta),
    );
    const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0.012 * out.x,
      0,
      0.012 * out.z,
    );
    const id: AutoMovieArchetypeUmbrellaRunner.Rib = `rib${i}`;
    builder.box(
      id,
      AutoMovieEngineVector3.create(0.004, rib, 0.004),
      AutoMovieEngineVector3.create(pivot.x, notch - rib / 2, pivot.z),
      { color: "#1f2a44" },
    );
    builder.affordance({
      id,
      kind: "hinge",
      extent: null,
      travel: AutoMovieArchetypeUmbrellaRunner.OPEN,
      parts: [id],
      // The rib swings out about the tangent at the notch.
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(pivot.x, notch, pivot.z),
        AutoMovieEngineVector3.create(-Math.cos(theta), 0, Math.sin(theta)),
        out,
      ),
      follows: { type: "table", id: "runner", table },
    });
  }
}
