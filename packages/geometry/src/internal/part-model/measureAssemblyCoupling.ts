import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelCouplingLinkage,
  IAutoMovieModelCouplingPassing,
  IAutoMovieModelCouplingPickup,
  IAutoMovieModelPlaceJoint,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { mechanismRows } from "../model-runtime/mechanismRows";
import { modelAnchor } from "../model-runtime/modelAnchor";
import { pickupRows } from "../model-runtime/pickupRows";
import { identity } from "../rigid-transforms/transform/identity";
import type { IAssemblyNames } from "./IAssemblyNames";

type Spec =
  | IAutoMovieModelCouplingLinkage
  | IAutoMovieModelCouplingPassing
  | IAutoMovieModelCouplingPickup;

/**
 * Measure at rest how two joints of an assembly move together by a linkage, a passing or a
 * pickup, as the values of both.
 *
 * A point is a use, or one of its ports or public sites as the `contact`, with a shift and a
 * turn from there. A use with copies is named with the key, as in `slat[3]`. Without a part,
 * the `contact` is a public site or a joint of the assembly.
 *
 * @param leader The joint that leads, by its id.
 * @param follower The joint that follows, by its id.
 * @param tell Hears what the mechanism cannot reach of a range.
 */
export function measureAssemblyCoupling(
  spec: Spec,
  leader: string,
  follower: string,
  names: Pick<IAssemblyNames, "joint" | "place" | "parent" | "frame">,
  tell: (reason: string) => void,
): readonly IJointLaw.IRow[] {
  const [from, onto]: readonly [IAssemblyNames.IJoint, IAssemblyNames.IJoint] =
    [jointOf(leader), jointOf(follower)];
  const [a, b] = [placeOf(leader, from), placeOf(follower, onto)];
  const near: ILocated = locate(spec.point);
  const far: ILocated = locate(
    spec.type === "passing" ? spec.plane : spec.against,
  );
  // The measures below name a point by its part alone, so each point is a part of its own.
  const [point, against]: readonly [IAutoMovieModelAnchor, IAutoMovieModelAnchor] =
    [{ part: NEAR }, { part: FAR }];
  const layout: Parameters<typeof mechanismRows>[3] = {
    anchor: ({ part }: IAutoMovieModelAnchor): IAutoMovieTransform =>
      (part === NEAR ? near : far).frame,
    images: { couplings: new Map() },
    input: { lines: [] },
  };
  const owners: ReadonlyMap<string, string> = new Map(
    ([[NEAR, near], [FAR, far]] as const).flatMap(([part, { link }]) =>
      link === null ? [] : [[part, link] as const],
    ),
  );
  const rows: readonly IJointLaw.IRow[] | null = spec.type === "pickup"
    ? pickupRows({ ...spec, point, against }, a, b, layout, owners, names.parent)
    : mechanismRows(
        spec.type === "passing"
          ? { ...spec, point, plane: against }
          : { ...spec, point, against },
        a,
        b,
        layout,
        owners,
        names.parent,
        new Map(),
        tell,
      );
  if (rows === null)
    throw new RangeError(`${leader} or ${follower} must state its range`);
  // A mechanism is measured from rest, and a joint of a part counts from its own 0.
  return rows.map((row) => ({
    leader: row.leader + from.home,
    follower: row.follower + onto.home,
  }));

  function jointOf(id: string): IAssemblyNames.IJoint {
    const joint: IAssemblyNames.IJoint | null = names.joint(id);
    if (joint === null)
      throw new RangeError(`${id} is a channel, and a ${spec.type} joins two joints`);
    return joint;
  }

  /** The joint of a part turns about its own +Y, or slides along it. */
  function placeOf(
    id: string,
    { kind, range, home }: IAssemblyNames.IJoint,
  ): IAutoMovieModelPlaceJoint {
    const back: number = range === null ? 0 : home - range[0];
    return {
      id,
      kind: kind === "slide" ? "slider" : "hinge",
      axis: { x: 0, y: 1, z: 0 },
      frame: names.frame(id),
      extent: null,
      ...(range === null ? { endless: true } : { travel: range[1] - home }),
      ...(back > 0 && { reverse: back }),
    };
  }

  function locate(anchor: IAutoMovieModelAnchor): ILocated {
    const unread: string | undefined = UNREAD.find(
      (key) => anchor[key] !== undefined,
    );
    if (unread !== undefined)
      throw new RangeError(`A coupling of a part does not read the "${unread}" of an anchor. Publish a site at the point, and name it as the "contact"`);
    const part: string | null = partOf(anchor.part);
    const at: IAssemblyNames.IPlace = find(part, anchor.contact);
    return {
      link: at.link,
      frame: modelAnchor(
        { ...anchor, part: null, contact: START },
        (id) => {
          throw new RangeError(`An anchor within another one names a public site alone, not the part "${id}"`);
        },
        (id) => (id === START ? at : find(null, id)).frame,
        () => [],
      ),
    };
  }

  function partOf(part: IAutoMovieModelAnchor["part"]): string | null {
    if (part === null || typeof part === "string") return part;
    if (part.path.length !== 1 || part.feature !== undefined)
      throw new RangeError("A coupling of a part names a use, and never what stands in it");
    return part.path[0];
  }

  function find(part: string | null, contact?: string): IAssemblyNames.IPlace {
    if (part === null && contact === undefined)
      return { link: null, frame: identity() };
    const place: IAssemblyNames.IPlace | null = names.place(part, contact);
    if (place === null)
      throw new RangeError(part === null
        ? `The assembly has no public site or joint "${contact}"`
        : contact === undefined
          ? `The assembly has no part "${part}"`
          : `The part "${part}" has no port or public site "${contact}"`);
    return place;
  }
}

type ILocated = IAssemblyNames.IPlace;

const NEAR: string = "point";
const FAR: string = "against";

/** Where the shifts of an anchor start. No site has an empty name. */
const START: string = "";

/** What an anchor may read of the shape of a part, which has a site in its place here. */
const UNREAD = [
  "copy",
  "align",
  "station",
  "limb",
  "touch",
  "cast",
  "nearest",
  "farthest",
] as const satisfies readonly (keyof IAutoMovieModelAnchor)[];
