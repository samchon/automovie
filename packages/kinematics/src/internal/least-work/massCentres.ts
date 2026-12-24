import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieRigMass,
} from "@automovie/interface";

/** List the links of a body that weigh something, or give `null` when a mass is not stated. */
export function massCentres(
  { bodies }: IAutoMovieResolvedStaging,
  body: number,
): readonly IMassCentre[] | null {
  const { rig } = bodies[body]!;
  const masses: ReadonlyMap<string, IAutoMovieRigMass | null> = new Map(
    rig.rig.links.map(({ id, mass }) => [id, mass]),
  );
  const centres: IMassCentre[] = [];
  for (const [link, { id }] of rig.links.entries()) {
    const own: IAutoMovieRigMass | null = masses.get(id)!;
    if (own === null) return null;
    if (own.mass > 0)
      centres.push({
        mass: own.mass,
        frame: { type: "fixed", body, link, site: -1, transform: { position: own.centre, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      });
  }
  return centres;
}

/** One link with a mass. */
interface IMassCentre {
  /** Kilograms. */
  readonly mass: number;

  /** Its own centre of mass as a frame of the link. */
  readonly frame: IAutoMovieResolvedFrameFixed;
}
