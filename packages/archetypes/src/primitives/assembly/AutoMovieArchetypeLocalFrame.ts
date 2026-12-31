import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartFrame,
  IAutoMoviePartFrameAim,
  IAutoMoviePartFrameFacing,
  IAutoMoviePartFrameTurns,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

import { declareAim } from "../../internal/primitives/local-frame/declareAim";
import { declareFacing } from "../../internal/primitives/local-frame/declareFacing";
import { declareMirrorSides } from "../../internal/primitives/local-frame/declareMirrorSides";
import { declarePort } from "../../internal/primitives/local-frame/declarePort";
import { declareProjectAlong } from "../../internal/primitives/local-frame/declareProjectAlong";
import { declareProjectArc } from "../../internal/primitives/local-frame/declareProjectArc";
import { declareProjectBounds } from "../../internal/primitives/local-frame/declareProjectBounds";
import { declareProjectEdge } from "../../internal/primitives/local-frame/declareProjectEdge";
import { declareProjectFarthest } from "../../internal/primitives/local-frame/declareProjectFarthest";
import { declareProjectRay } from "../../internal/primitives/local-frame/declareProjectRay";
import { declareQuaternion } from "../../internal/primitives/local-frame/declareQuaternion";
import { declareTurns } from "../../internal/primitives/local-frame/declareTurns";

/**
 * Local frames, ports, shape projections and rig mirror maps written as plain interface values.
 *
 * Authored coordinates, angles and projections pass unchanged to the compiler.
 */
export namespace AutoMovieArchetypeLocalFrame {
  type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

  /** A draw expression or literal in the units of its field. */
  export type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** A translated frame origin `[x, y, z]` in metres, each coordinate literal or expression. */
  export type Point = readonly [Measure, Measure, Measure];

  /** An orientation direction, either explicit or aimed at another port. */
  export type Direction = Point | IAutoMoviePartFrameAim;

  /** One authored turn about a current axis. */
  export type Turn = Bind<
    | IAutoMoviePartFrameTurns.ITurn
    | IAutoMoviePartFrameTurns.IProjection
    | IAutoMoviePartFrameTurns.IUntil
  >;

  /** A coordinate named by its name or by its ball axis. */
  export type Coordinate = string | IAutoMovieRigCoordinate;

  /** A symmetry map of a rig onto itself. */
  export type Symmetry = IAutoMoviePartAssembly.ISymmetry;

  /** Inputs of a mirror across a plane through the root origin. */
  export interface IMirrorInput {
    /** Name of the map. */
    readonly id: string;
    /** Axis from one side of the thing to the other. */
    readonly across: "x" | "y" | "z";
    /** Public names of sites and coordinates that change places. */
    readonly pairs: readonly (readonly [string, string])[];
    /** Coordinates whose sense turns over. A name or a ball axis. */
    readonly opposed?: readonly Coordinate[];
    /** Forward shifts in degrees or metres, by coordinate name. */
    readonly offsets?: Readonly<Record<string, number>>;
    /** Draw expressions under which the paired coordinates exist, by name. */
    readonly conditions?: Readonly<Record<string, Measure>>;
    /** Passed to the Interface symmetry value. */
    readonly sameParts?: Symmetry["sameParts"];
    /** Passed to the Interface symmetry value. */
    readonly enabled?: Symmetry["enabled"];
  }

  /** Options of a shape projection that does not fix the frame origin. */
  export interface IRayOptions {
    /** Signed distance from the hit along the outward normal, metres. */
    readonly normalOffset?: IAutoMoviePartLeaf.IRay["normalOffset"];
    /** Translation after the normal shift, in leaf axes and metres. */
    readonly offset?: IAutoMoviePartLeaf.IRay["offset"];
    /** Orient `+Y` along the outward normal, keeping `+X` tangent. */
    readonly normal?: IAutoMoviePartLeaf.IRay["normal"];
  }

  /** A frame translated to `xyz` and turned about its own axes in written order. */
  export function turns(
    xyz: Point,
    turns: readonly Turn[],
  ): Bind<IAutoMoviePartFrameTurns> {
    return declareTurns(xyz, turns);
  }

  /** A frame translated to `xyz` with `+Y` out and `+X` along. */
  export function facing(
    xyz: Point,
    out: Direction,
    along?: Direction,
  ): Bind<IAutoMoviePartFrameFacing> {
    return declareFacing(xyz, out, along);
  }

  /** Direct a facing frame toward another port, anchor or sibling path. */
  export function aim(to: IAutoMoviePartFrameAim["to"]): IAutoMoviePartFrameAim {
    return declareAim(to);
  }

  /** A frame translated to `xyz` with the explicit unit quaternion `xyzw`. */
  export function quaternion(
    xyz: Point,
    xyzw: readonly [number, number, number, number],
  ): Bind<IAutoMoviePartFrame> {
    return declareQuaternion(xyz, xyzw);
  }

  /** A port with the stated frame, accepted direction and optional radial fit. An omitted accepted direction is `both`. */
  export function port(
    frame: Bind<IAutoMoviePartDeclaredFrame>,
    accepts?: IAutoMoviePartPort["accepts"],
    fit?: IAutoMoviePartPort["fit"],
  ): IAutoMoviePartPort {
    return declarePort(frame, accepts, fit);
  }

  /** Place the frame origin on the leaf bounds at the chosen sides. */
  export function projectBounds(
    align: IAutoMoviePartLeaf.IBounds["align"],
  ): IAutoMoviePartLeaf.IBounds {
    return declareProjectBounds(align);
  }

  /** Place the frame origin at the farthest point in the stated direction. */
  export function projectFarthest(
    toward: IAutoMoviePartLeaf.IFarthest["toward"],
  ): IAutoMoviePartLeaf.IFarthest {
    return declareProjectFarthest(toward);
  }

  /** Cast a ray from the frame origin and move it to the first entry or last exit. */
  export function projectRay(
    type: IAutoMoviePartLeaf.IRay["type"],
    toward: IAutoMoviePartLeaf.IRay["toward"],
    options?: IRayOptions,
  ): IAutoMoviePartLeaf.IRay {
    return declareProjectRay(type, toward, options);
  }

  /** Place the frame at an angle on an elliptic arc of a path. */
  export function projectArc(
    arc: IAutoMoviePartLeaf.IArc["arc"],
    angle: IAutoMoviePartLeaf.IArc["angle"],
  ): IAutoMoviePartLeaf.IArc {
    return declareProjectArc(arc, angle);
  }

  /** Place the frame on a station of a straight outer edge at mid-depth. */
  export function projectEdge(
    edge: IAutoMoviePartLeaf.IEdge["edge"],
    at: IAutoMoviePartLeaf.IEdge["at"],
    axes?: IAutoMoviePartLeaf.IEdge["axes"],
  ): IAutoMoviePartLeaf.IEdge {
    return declareProjectEdge(edge, at, axes);
  }

  /** Place the frame at a share of centreline length along a strut, path or tube. */
  export function projectAlong(
    fraction: IAutoMoviePartLeaf.IAlong["fraction"],
    axis?: IAutoMoviePartLeaf.IAlong["axis"],
  ): IAutoMoviePartLeaf.IAlong {
    return declareProjectAlong(fraction, axis);
  }

  /** Map one side of a rig onto the other, both ways, across the stated plane. */
  export function mirrorSides(input: IMirrorInput): Symmetry {
    return declareMirrorSides(input);
  }
}
