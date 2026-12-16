import assert from "node:assert/strict";
import { createRequire } from "node:module";
import type { IAutoMovieExportFile } from "@automovie/interface";

import type { IKhronosValidator } from "./IKhronosValidator";

/** Resolve only the emitted file set so no missing dependency can pass by accident. */
export async function checkGltfFiles(files: readonly IAutoMovieExportFile[]): Promise<void> {
  const validator: IKhronosValidator = createRequire(__filename)("gltf-validator");
  const resources: Map<string, Uint8Array> = new Map();
  for (const file of files.slice(1)) resources.set(file.name, file.bytes);
  const main: IAutoMovieExportFile = files[0]!;
  const { issues } = await validator.validateBytes(main.bytes, {
    uri: main.name, writeTimestamp: false, maxIssues: 0,
    async externalResourceFunction(uri: string): Promise<Uint8Array> {
      const bytes: Uint8Array | undefined = resources.get(uri);
      assert.ok(bytes, `Missing emitted resource ${uri}`);
      return bytes;
    },
  });
  assert.equal(issues.truncated, false);
  assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages));
  assert.equal(issues.numWarnings, 0, JSON.stringify(issues.messages));
}
