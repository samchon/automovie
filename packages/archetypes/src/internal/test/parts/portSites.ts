import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Give an assembly a port `site:<name>` on each of its sites, so a posed port tells where the
 * site is. The port goes to the part that has the site and is forwarded from there. A site of
 * a registered or imported part has no port, and the compiler names it. The far side of each
 * joint that a control moves is the port `joint:<control>`.
 */
export function portSites(source: IAutoMoviePartAssembly): IAutoMoviePartAssembly {
  // A site may name a use in another branch, or a leaf extended by a nested group.
  const part = AutoMovieGeometryModel.expandPartGroups(source, (finding) =>
    assert.fail(JSON.stringify(finding)),
  );
  const uses: Record<string, IAutoMoviePartUse> = { ...part.uses };
  const ports: Record<string, NonNullable<IAutoMoviePartAssembly["ports"]>[string]> = {
    ...part.ports,
  };
  // A draw can forward several sites and controls from a single mechanism.
  // Prepare its probes once, including controls whose joint is below the draw.
  const prepared = new Set<string>();
  const child = (key: string): IAutoMoviePartAssembly | undefined => {
    const use = uses[key];
    if (!use) return undefined;
    if (use.part.type !== "assembly") return undefined;
    if (prepared.has(key)) return use.part;
    const nested = portSites(use.part);
    uses[key] = { ...use, part: nested };
    prepared.add(key);
    return nested;
  };
  for (const [name, reference] of Object.entries(part.sites ?? {})) {
    const use: IAutoMoviePartUse | undefined = uses[reference.use];
    const nested = child(reference.use);
    if (use !== undefined && use.part.type !== "reference" && !nested)
      uses[reference.use] = { ...use, part: withPort(use.part, reference.name) };
    ports[`site:${name}`] = { ...reference, name: `site:${reference.name}` };
  }
  for (const [name, control] of Object.entries(part.controls ?? {})) {
    if ("joint" in control) {
      const join = part.joins?.[control.joint];
      if (join !== undefined) ports[`joint:${name}`] = join.to;
    } else if ("use" in control) {
      const port = `joint:${control.name}`;
      if (child(control.use)?.ports?.[port] !== undefined)
        ports[`joint:${name}`] = { ...control, name: port };
    }
  }
  return { ...part, uses, ports };
}

function withPort(part: IAutoMoviePart, site: string): IAutoMoviePart {
  if (part.type !== "leaf" && part.type !== "frame") return part;
  const surface = part.sites?.[site];
  if (surface === undefined) return part;
  const port: IAutoMoviePartPort | IAutoMoviePartLeaf.IPort =
    part.type === "leaf" && "project" in surface && surface.project !== undefined
      ? { frame: surface.frame, accepts: "both", project: surface.project }
      : { frame: surface.frame, accepts: "both" };
  const name = `site:${site}`;
  const ports = { ...part.ports, [name]: port };
  if (part.type !== "leaf" || !part.form?.follows) return { ...part, ports };
  // The probe must take the site's authored positions at every row, including
  // rows where it returns to the rest frame by omission.
  const rows = part.form.rows.map((row) => {
    const position = row.sites?.[site];
    return position === undefined ? row : { ...row, ports: { ...row.ports, [name]: position } };
  });
  return { ...part, ports, form: { ...part.form, rows } };
}
