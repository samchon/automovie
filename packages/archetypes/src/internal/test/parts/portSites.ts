import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

/**
 * Give an assembly a port `site:<name>` on each of its sites, so a posed port tells where the
 * site is. The port goes to the part that has the site and is forwarded from there. A site of
 * a registered or imported part has no port, and the compiler names it. The far side of each
 * joint that a control moves is the port `joint:<control>`.
 */
export function portSites(part: IAutoMoviePartAssembly): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = { ...part.uses };
  const ports: Record<string, NonNullable<IAutoMoviePartAssembly["ports"]>[string]> = {
    ...part.ports,
  };
  for (const [name, reference] of Object.entries(part.sites ?? {})) {
    const use: IAutoMoviePartUse | undefined = uses[reference.use];
    if (use !== undefined && use.part.type !== "reference")
      uses[reference.use] = { ...use, part: withPort(use.part, reference.name) };
    ports[`site:${name}`] = { ...reference, name: `site:${reference.name}` };
  }
  for (const [name, control] of Object.entries(part.controls ?? {})) {
    const join = "joint" in control ? part.joins[control.joint] : undefined;
    if (join !== undefined) ports[`joint:${name}`] = join.to;
  }
  return { ...part, uses, ports };
}

function withPort(part: IAutoMoviePart, site: string): IAutoMoviePart {
  if (part.type === "assembly") return portSites(part);
  if (part.type !== "leaf" && part.type !== "frame") return part;
  const surface = part.sites?.[site];
  if (surface === undefined) return part;
  const port: IAutoMoviePartPort = { frame: surface.frame, accepts: "both" };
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
