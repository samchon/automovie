import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigContents,
  IAutoMovieRigMass,
} from "@automovie/interface";

/** What a rounded sum may leave of a mass that went away whole, as a share of it. */
const ROUNDING: number = 16 * Number.EPSILON;

/**
 * Weigh the links with their rooms as full as they are in a pose.
 *
 * The mass of a link holds the contents of rest. What they weigh now less what they weigh
 * then is added to it. A link whose mass is assumed lacks them, so all of them are added.
 * Masses, first moments and inertias about one point add up, so no
 * order of the rooms matters.
 *
 * @param masses The mass of each link at rest, by its number.
 * @param read The value of a coordinate by its number.
 * @returns `masses` itself where no link holds contents.
 */
export function fillMasses(
  rig: IAutoMovieResolvedRig,
  masses: readonly IAutoMovieRigMass[],
  read: (coordinate: number) => number,
): readonly IAutoMovieRigMass[] {
  const filled: Map<number, IAutoMovieRigMass> = new Map();
  for (const { id, mass, contents } of rig.rig.links) {
    if (!contents?.length) continue;
    const link: number = rig.links.findIndex((one) => one.id === id);
    const whole: IAutoMovieRigMass | undefined = masses[link];
    if (whole === undefined) continue;
    const load: Float64Array = new Float64Array(10);
    addMass(load, whole, 1);
    for (const room of contents) {
      if (mass !== null)
        addRoom(load, room, shareOf(rig, room, (coordinate) => rig.coordinates[coordinate]!.rest), -1);
      addRoom(load, room, shareOf(rig, room, read), 1);
    }
    filled.set(link, massOf(load, whole.mass));
  }
  return filled.size === 0
    ? masses
    : masses.map((mass, link) => filled.get(link) ?? mass);
}

/** The share of a room that is full. A channel that the rig does not have adds nothing. */
function shareOf(
  { coordinates }: IAutoMovieResolvedRig,
  { share, channels }: IAutoMovieRigContents,
  read: (coordinate: number) => number,
): number {
  return channels.reduce((sum, { id, factor }) => {
    const coordinate: number = coordinates.findIndex(
      ({ of, axis }) => axis === null && of === id,
    );
    return coordinate < 0 ? sum : sum + factor * read(coordinate);
  }, share);
}

/** Add what a room holds at a share, a mixture of the two rows beside it. */
function addRoom(
  load: Float64Array,
  { rows }: IAutoMovieRigContents,
  share: number,
  factor: number,
): void {
  const next: number = rows.findIndex((row) => row.share > share);
  if (next <= 0) {
    const end: IAutoMovieRigContents.IRow | undefined = next < 0
      ? rows[rows.length - 1]
      : rows[0];
    if (end) addMass(load, end.mass, factor);
    return;
  }
  const [below, above] = [rows[next - 1]!, rows[next]!];
  const way: number = (share - below.share) / (above.share - below.share);
  addMass(load, below.mass, factor * (1 - way));
  addMass(load, above.mass, factor * way);
}

/** Add a mass as its kilograms, its first moment and its inertia `xx yy zz yz zx xy` about the origin. */
function addMass(
  load: Float64Array,
  { mass, centre: { x, y, z }, moments, products }: IAutoMovieRigMass,
  factor: number,
): void {
  [
    mass,
    mass * x,
    mass * y,
    mass * z,
    moments.x + mass * (y * y + z * z),
    moments.y + mass * (z * z + x * x),
    moments.z + mass * (x * x + y * y),
    products.x - mass * y * z,
    products.y - mass * z * x,
    products.z - mass * x * y,
  ].forEach((value, index) => {
    load[index] = load[index]! + factor * value;
  });
}

/** Read a mass back about its own centre. */
function massOf(load: Float64Array, whole: number): IAutoMovieRigMass {
  const [mass, mx, my, mz, xx, yy, zz, yz, zx, xy] = load as unknown as Row;
  if (!(mass > ROUNDING * whole)) {
    const none = { x: 0, y: 0, z: 0 };
    return { mass: 0, centre: none, moments: none, products: none };
  }
  const [x, y, z] = [mx / mass, my / mass, mz / mass];
  return {
    mass,
    centre: { x, y, z },
    moments: {
      x: xx - mass * (y * y + z * z),
      y: yy - mass * (z * z + x * x),
      z: zz - mass * (x * x + y * y),
    },
    products: {
      x: yz + mass * y * z,
      y: zx + mass * z * x,
      z: xy + mass * x * y,
    },
  };
}

type Row = readonly [
  number, number, number, number, number, number, number, number, number, number,
];
