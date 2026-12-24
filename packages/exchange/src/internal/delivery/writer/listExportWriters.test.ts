import { throwsError } from "@automovie/config";
import type {
  IAutoMovieExportModel,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieExportTimeline,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieExport } from "../../../export";

const source: IAutoMovieExportSource = { acquire: () => null };

const request: IAutoMovieExportModel = {
  type: "model",
  model: "box",
  revision: "one",
  evaluation: { type: "rest" },
  target: { format: "gltf", recipient: "glTF 2.0", extensions: [], influences: 4 },
  limits: { captureBytes: 1024, outputBytes: 65536, samples: 32 },
  required: ["geometry"],
  budgets: [],
  allow: [{ feature: "audio", loss: "unsupported", source: null }],
};

/** One second of one shot whose take is missing. */
const timeline: IAutoMovieExportTimeline = {
  name: "Cut",
  schema: "0.18.1",
  frameRate: { numerator: 24, denominator: 1 },
  media: { type: "shots", shots: {} },
  markers: [],
  cut: [],
  sequence: {
    id: "cut",
    name: null,
    rate: { numerator: 24, denominator: 1 },
    duration: 1,
    entries: [],
  },
};

const own: AutoMovieExport.IWriter = {
  format: "glb",
  suffixes: [".glb"],
  admit: () => ({ success: false, value: null, errors: [] }),
};

function formats(module: AutoMovieExport.IModule): string[] {
  return AutoMovieExport.writers(module).map(({ format }: AutoMovieExport.IWriter): string => format);
}

describe("writers of a module", (): void => {
  it("begins with the format that the request names", (): void => {
    assert.deepEqual(formats({ exportSource: source, exportRequest: request }), ["gltf", "glb"]);
    assert.deepEqual(
      formats({
        exportSource: source,
        exportRequest: { ...request, target: { ...request.target, format: "glb" } },
      }),
      ["glb", "gltf"],
    );
  });

  it("offers a cut no format of a scene", (): void => {
    assert.deepEqual(formats({ exportTimeline: timeline }), ["otio"]);
  });

  it("puts the module's own writer first and in the place of one of equal name", (): void => {
    const module: AutoMovieExport.IModule = { exportSource: source, exportRequest: request, exportWriter: own };
    assert.deepEqual(formats(module), ["glb", "gltf"]);
    assert.equal(AutoMovieExport.writers(module)[0], own);
    assert.deepEqual(formats({ exportWriter: own }), ["glb"]);
  });

  it("refuses a module that exports nothing to write, or both a scene and a cut", (): void => {
    assert.ok(throwsError(
      (): unknown => AutoMovieExport.writers({ exportRequest: request }),
      ["exportSource", "exportTimeline", "exportWriter"],
    ));
    assert.ok(throwsError(
      (): unknown => AutoMovieExport.writers({ exportSource: source, exportTimeline: timeline }),
      "separate modules",
    ));
  });

  it("gives the source the named format, the tighter limit and no permission in strict mode", (): void => {
    const seen: unknown[] = [];
    const module: AutoMovieExport.IModule = {
      exportRequest: request,
      exportSource: {
        acquire: (asked: IAutoMovieExportRequest): null => {
          seen.push([asked.target.format, asked.limits.outputBytes, asked.allow.length]);
          return null;
        },
      },
    };
    const [gltf, glb]: readonly AutoMovieExport.IWriter[] = AutoMovieExport.writers(module);
    assert.equal(gltf!.admit(module, { strict: false }).success, false);
    assert.equal(glb!.admit(module, { strict: true, maximumBytes: 100 }).success, false);
    gltf!.admit(module, { strict: false, maximumBytes: 65537 });
    assert.deepEqual(seen, [["gltf", 65536, 1], ["glb", 100, 0], ["gltf", 65536, 1]]);
  });
});
