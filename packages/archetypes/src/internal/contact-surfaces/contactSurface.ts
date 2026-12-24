import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
  IAutoMovieRigSurfaceLine,
  IAutoMovieRigSurfacePatch,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

type Bind = IAutoMovieModelDeclaration.IBind<number, string>;
type Corner = Readonly<{ x: Bind; z: Bind }>;
type Surface = IAutoMovieModelDeclaration.IBind<
  IAutoMovieRigSurfaceLine | IAutoMovieRigSurfacePatch,
  string
>;
type Size = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelSite.Size | undefined,
  string
>;

/** Corners of the polygon that stands for a round face. */
const FACE_CORNERS: number = 16;

/** Points of the polygon that stands for a wheel's rim. */
const RIM_POINTS: number = 24;

/**
 * The surface at which a contact touches, from the sizes its author states, in
 * the contact's own frame with `+Y` outward.
 *
 * A size means what `IAutoMovieAffordance` says of it: what is held or stood on
 * along `+X` is a line with its thickness, what has a width and a depth is a
 * rectangle, and what has a radius is a round face. No prop is named here.
 *
 * A polygon of `n` corners misses its circle by `1 − cos(π / n)` of the radius:
 * 1.9 % for a round face and 0.9 % for a rim.
 *
 * @param contact The contact as its author declares it.
 * @returns Its surface, or `undefined` where it touches at a point or a size is
 *   read from a part.
 * @todo A size read from a part, `cover` or `to` is known only to the model
 *   compiler. A `surface` of a site that takes such a size replaces the
 *   `undefined`.
 * @todo The frame of an `aperture` has `+Z` through the opening, and a patch lies
 *   square to `+Y`. A surface with a frame of its own gives it one.
 */
export function contactSurface(contact: IContact): Surface | undefined {
  const { kind, outline } = contact;
  const length = stated(contact.length);
  const width = stated(contact.width);
  const depth = stated(contact.depth);
  const radius = stated(contact.radius);
  const aperture = stated(contact.aperture);
  switch (kind) {
    case "handle":
    case "bar":
    case "rein":
    case "ledge":
      if (
        length === undefined ||
        (aperture === undefined && (contact.aperture !== undefined || "limb" in contact.at))
      )
        return undefined;
      return {
        type: "line",
        points: [
          { x: share(-0.5, length), y: 0, z: 0 },
          { x: share(0.5, length), y: 0, z: 0 },
        ],
        closed: false,
        radius:
          kind === "bar" && radius !== undefined ? radius : share(0.5, aperture ?? 0),
      };
    case "surface":
    case "pedal":
    case "stirrup":
    case "cavity":
      if (outline === "face") return undefined;
      if (outline !== undefined)
        return { type: "patch", outline: outline.map(({ x, z }) => ({ x, z })) };
      return width === undefined || depth === undefined
        ? undefined
        : rectangle(width, share(-0.5, depth), share(0.5, depth));
    case "seat":
      return width === undefined || depth === undefined
        ? undefined
        : rectangle(width, share(-1, depth), 0);
    case "wheel":
      return radius === undefined
        ? undefined
        : {
            type: "line",
            points: circle(radius, RIM_POINTS).map(({ x, z }) => ({ x, y: 0, z })),
            closed: true,
            radius: share(0.5, aperture ?? 0),
          };
    case "socket":
    case "circular-aperture":
    case "knob":
    case "button":
    case "trigger":
    case "hook":
      return radius === undefined
        ? undefined
        : { type: "patch", outline: circle(radius, FACE_CORNERS) };
    default:
      return undefined;
  }
}

/** What the surface of a contact is read from. */
interface IContact {
  readonly kind: string;
  /** An anchor on a `limb` measures the limb, which only the compiler reads. */
  readonly at: object;
  readonly outline?:
    | "face"
    | readonly Readonly<{ x: Bind; y: Bind; z: Bind }>[]
    | undefined;
  readonly length?: Size;
  readonly width?: Size;
  readonly depth?: Size;
  readonly radius?: Size;
  readonly aperture?: Size;
}

/** A size its author states, not one that the compiler reads from a part. */
function stated(size: Size): Bind | undefined {
  if (size === undefined || typeof size === "number") return size;
  return "dimension" in size || "operator" in size ? size : undefined;
}

function share(factor: number, size: Bind): Bind {
  return typeof size === "number" ? factor * size : scaled(factor, size);
}

function rectangle(width: Bind, back: Bind, front: Bind): Surface {
  const left: Bind = share(-0.5, width);
  const right: Bind = share(0.5, width);
  return {
    type: "patch",
    outline: [
      { x: left, z: back },
      { x: right, z: back },
      { x: right, z: front },
      { x: left, z: front },
    ],
  };
}

function circle(radius: Bind, corners: number): readonly Corner[] {
  return Array.from({ length: corners }, (_, index: number): Corner => {
    const angle: number = (2 * Math.PI * index) / corners;
    return {
      x: share(Math.cos(angle), radius),
      z: share(Math.sin(angle), radius),
    };
  });
}
