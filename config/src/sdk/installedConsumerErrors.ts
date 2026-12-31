import { packedEntryErrors } from "../bundle/packedEntryErrors.ts";
import type { ISdkManifest } from "../internal/surface/ISdkManifest";

interface IMember {
  source: ISdkManifest;
  installed: { name: string } & ISdkManifest["publishConfig"];
  /** Paths relative to this installed package, resolved from the consumer. */
  resolved: Record<string, string>;
  /** SDK dependencies resolved from this package's own install location. */
  dependencies: string[];
  expected: string[];
}

/** Check actual consumer resolution separately from the contents of the tarballs. */
export function installedConsumerErrors(
  members: readonly IMember[],
  evidence: { source: string; installed: string; guide: string; citations: string },
): string[] {
  const errors: string[] = [];
  const names = new Set(members.map(({ source }) => source.name));
  for (const name of ["automovie", "@automovie/host", "@automovie/compiler",
    "@automovie/exchange", "@automovie/render", "@automovie/evidence"])
    if (!names.has(name)) errors.push("Missing consumer dependency " + name);
  for (const { source, installed, resolved, dependencies, expected } of members) {
    const { name, publishConfig } = source;
    for (const problem of packedEntryErrors(source, installed))
      errors.push(name + ": " + problem);
    for (const dependency of expected)
      if (!dependencies.includes(dependency)) errors.push(name + " cannot load " + dependency);
    for (const dependency of dependencies)
      if (!expected.includes(dependency)) errors.push(name + " unexpectedly loads " + dependency);
    if (["automovie", "@automovie/compiler", "@automovie/render"].includes(name) &&
      dependencies.includes("@automovie/host"))
      errors.push(name + " depends on Host publication");
    if (name === "@automovie/compiler" && dependencies.includes("@automovie/render"))
      errors.push("Compiler sessions depend on Render");
    for (const [key, entry] of Object.entries(publishConfig.exports)) {
      if (typeof entry === "string") continue;
      const specifier = name + key.slice(1);
      if (!entry.default || resolved[specifier] !== entry.default.replace(/^\.\//u, ""))
        errors.push("Wrong public entry " + specifier);
      if (!entry.types || resolved[specifier + "#types"] !== entry.types.replace(/^\.\//u, ""))
        errors.push("Missing public declaration " + specifier);
    }
    if (name === "automovie" && (!publishConfig.bin?.automovie ||
      resolved["bin"] !== publishConfig.bin.automovie))
      errors.push("Missing automovie launcher");
    if (name === "@automovie/host" && !resolved["@automovie/host/executable"])
      errors.push("Missing Host executable");
  }
  if (evidence.source.replaceAll("\r\n", "\n") !== evidence.installed.replaceAll("\r\n", "\n") ||
    !evidence.installed.includes('from "@automovie/evidence"'))
    errors.push("Wrong installed evidence.config.ts");
  if (!evidence.guide.includes("](citations.md)") ||
    !evidence.citations.includes("`evidence.config.ts`"))
    errors.push("Broken production citation link");
  return errors;
}
