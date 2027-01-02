import * as fs from "node:fs";
import * as path from "node:path";
import { API } from "typescript/sync";

import { operationsOf } from "./operationsOf.ts";
import { selectedFiles } from "./selectedFiles.ts";
import type { IOperation } from "./IOperation.ts";

/** Independently list the public operations of the selected files. */
export function independentOperations(home: string, patterns: readonly string[]): IOperation[] {
  const api: API = new API({ cwd: process.cwd() });
  try {
    return selectedFiles(home, patterns).flatMap((file) => {
      const retained = api.createSourceFile(file, fs.readFileSync(path.join(home, "src", file), "utf8"));
      try {
        return operationsOf(retained.sourceFile.statements)
          .map((symbol): IOperation => ({ address: `src/${file}#${symbol}`, file: `src/${file}`, symbol }));
      } finally {
        retained.dispose();
      }
    });
  } finally {
    api.close();
  }
}
