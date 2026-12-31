import { AutoMovieGeometryDependency } from "@automovie/geometry";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";

/**
 * The files that a source file requires once it is compiled to CommonJS. An
 * import of types alone leaves no `require`.
 */
function requiredBy(file: string): string[] {
  const text: string = fs.readFileSync(file, "utf8");
  return [...text.matchAll(/^(?:import|export)\s+(?!type\b)(?:([^"';]*?)\s*from\s*)?"(\.[^"]+)"/gmu)]
    .filter(([, names]: RegExpMatchArray): boolean => {
      const listed: string | undefined = /^\{([^}]*)\}$/u.exec(names ?? "")?.[1];
      return listed === undefined || listed.split(",").some((name: string): boolean =>
        name.trim() !== "" && !name.trim().startsWith("type "));
    })
    .map(([, , target]: RegExpMatchArray): string => {
      const base: string = path.resolve(path.dirname(file), target!);
      const found: string | undefined = [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), base]
        .find((one: string): boolean => fs.existsSync(one) && fs.statSync(one).isFile());
      assert.ok(found !== undefined, `${file} imports ${target}`);
      return found;
    });
}

test("Verify polygon ring queries perform no face skin or corrective work", (): void => {
  const seen = new Set<string>();
  function visit(file: string): void {
    if (seen.has(file)) return;
    seen.add(file);
    for (const dependency of requiredBy(file)) visit(dependency);
  }
  visit(path.resolve(__dirname, "internal/model/humanRings.ts"));
  assert.ok(seen.has(path.resolve(__dirname, "internal/ring-modules/resolveRingModules.ts")));
  // The rigid and realistic drawings use the same measured trunk table.
  // No executable loft builder, weight solver or skin rig is needed here.
  const shared = [...seen].map((file) => path.relative(__dirname, file).split(path.sep).join("/"))
    .filter((file) => /(?:^|\/)(?:skin-rig|skin-weights|self-contact|profile-loft|skeleton\/skin)\//u.test(file));
  assert.deepEqual(shared, ["internal/profile-loft/limb/HUMAN_TRUNK_FORM.ts"]);
});

test("no files of the package require each other in a cycle", (): void => {
  // A bundler may run the body of a required CommonJS module early. Files that
  // wait for each other then read a name before it is set.
  const files: string[] = fs.readdirSync(__dirname, { recursive: true, encoding: "utf8" })
    .filter((file: string): boolean => /\.tsx?$/u.test(file) && !/\.test\.tsx?$/u.test(file))
    .map((file: string): string => path.resolve(__dirname, file));
  const slots: Map<string, number> = new Map(
    files.map((file: string, slot: number): [string, number] => [file, slot]),
  );
  const rows: number[][] = files.map((file: string): number[] =>
    requiredBy(file).flatMap((target: string): number[] => slots.has(target) ? [slots.get(target)!] : []));
  assert.ok(rows.flat().length > files.length, "the imports are read");
  const cycles: readonly number[] = AutoMovieGeometryDependency.couple(rows);
  assert.deepEqual(
    files.filter((_: string, slot: number): boolean =>
      cycles[slot] !== slot || cycles.indexOf(slot) !== cycles.lastIndexOf(slot) || rows[slot]!.includes(slot)),
    [],
  );
});
