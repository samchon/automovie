import type { IAutoMovieSite } from "../entity/IAutoMovieSite";
import type { IAutoMovieVehicle } from "../entity/IAutoMovieVehicle";
import type { IAutoMovieGarmentCut, IAutoMovieGarmentSection } from "../garment";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSharedSkeleton,
} from "../human";
import type { IAutoMoviePhysicalProfile } from "../physics";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieBodyMeasure } from "../skeleton";
import type { IAutoMovieSoftBodySurface } from "../soft";
import type { IAutoMovieAffordance } from "./IAutoMovieAffordance";
import type { IAutoMovieBody } from "./IAutoMovieBody";
import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";
import type { IAutoMovieHingeResistance } from "./IAutoMovieHingeResistance";
import type { IAutoMovieModel } from "./IAutoMovieModel";
import type { AutoMovieModelMaterial } from "./declaration/AutoMovieModelMaterial";
import type { IAutoMovieModelAnchor } from "./declaration/IAutoMovieModelAnchor";
import type { IAutoMovieModelJoint } from "./declaration/IAutoMovieModelJoint";

/**
 * Result types indexed by independent product query. Requesting one never
 * implies computing the others. See Drake's AnchorFrames and Newton's
 * MeshAdjacencyData in newton/_src/geometry/mesh.py.
 */
export interface IAutoMovieModelProducts {
  /** Lossless mapping from authored features to published part and cell ids. */
  readonly features: readonly {
    readonly source: IAutoMovieModelAnchor.IPart;
    readonly partId: string;
    readonly cells: readonly number[];
    readonly frame: IAutoMovieTransform;
  }[];

  /** Rigid body projection. A visual-only model has no body. */
  readonly body: IAutoMovieBody | null;

  /** Axis-aligned rest bounds in model metres. */
  readonly restExtent: {
    readonly min: IAutoMovieVector3;
    readonly max: IAutoMovieVector3;
  };

  /** Scene projection retaining imported payload and rig references. */
  readonly scene: IAutoMovieModel;

  /** Named contact points and unit outward normals at rest in model space. */
  readonly contacts: readonly IAutoMovieModelProducts.IContact[];

  /** Rest affordances in model space. */
  readonly affordances: readonly IAutoMovieAffordance[];

  /** Named sites in carrying link frames. */
  readonly sites: readonly IAutoMovieSite[];

  /** Non-Human links and effectors. Null when no entity is declared. */
  readonly entity: IAutoMovieCompiledModel["entity"];

  /** Fixed groups included. Null for a drawing without mass. */
  readonly properties: IAutoMovieCompiledModel["properties"];

  /** Kilograms by qualified part id. */
  readonly masses: IAutoMovieCompiledModel["masses"];

  /** Part-local collision hulls, indexed by qualified part id. */
  readonly convexCells: IAutoMovieCompiledModel["cells"];

  /** Rest solids by physical part. Empty for a visual-only model. */
  readonly solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;

  /** Qualified parts welded directly or transitively to the root. */
  readonly fixedParts: readonly string[];

  /** Parent-first joint order shared by all prepared readers. */
  readonly joints: readonly IAutoMovieModelProducts.IJoint[];

  /** All parts moved by each driver, including followers and nested joints. */
  readonly drivenParts: Readonly<Record<string, readonly string[]>>;

  /** Local endpoints. The reader resolves their spans at a pose. */
  readonly lines: IAutoMovieCompiledModel["spans"];

  /** Wind-loaded elastic beams by part. */
  readonly beams: IAutoMovieCompiledModel["stems"];

  /** Driven and towed mechanisms share a rest measurement request. */
  readonly runningGear: IAutoMovieVehicle | IAutoMovieVehicle.ITowed;

  /** Neutral observations and rig products. A skeleton needs no skin. */
  readonly anthropometry: IAutoMovieHumanBodyMeasures;
  readonly measure: IAutoMovieBodyMeasure;
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  readonly jointTable: IAutoMovieHumanJointTable;
  readonly profile: IAutoMoviePhysicalProfile;
  readonly polygon: IAutoMovieModel;
  readonly skin: IAutoMovieHumanPreparedSkin;

  /** Neutral fit in layer order. Time-dependent drape belongs to motion. */
  readonly wearer: Omit<IAutoMovieGarmentWearer, "accepts">;
  readonly section: IAutoMovieGarmentSection;
  readonly cut: IAutoMovieGarmentCut;
  readonly layers: readonly IAutoMovieModelProducts.ILayer[];

  /** Physical material at the requested part. */
  readonly surface: AutoMovieModelMaterial;

  /** Measured dimensionless coefficients for the requested material pair. */
  readonly friction: {
    readonly static: number;
    readonly kinetic: number;
    readonly source: string;
  };

  /** Inertia in kg m² about the requested line. */
  readonly moment: number;

  /** Inertia in kg m² about the requested joint axis. */
  readonly jointMoment: number;

  /** Rest inertia and friction torque at the requested pull site. */
  readonly jointResistance: IAutoMovieHingeResistance;

  /** Resolved values in the units recorded by provenance. */
  readonly dimensions: IAutoMovieCompiledModel["dimensions"];

  /** Sources of dimension choices and declared units. */
  readonly provenance: IAutoMovieCompiledModel["provenance"];

  /** Sound class on impact. Absence means unspecified. */
  readonly acoustic: IAutoMovieCompiledModel["acoustic"];

  /** Normal coefficient, null when unknown. */
  readonly restitution: IAutoMovieCompiledModel["restitution"];

  /** Declared flight properties, null when absent. */
  readonly drag: IAutoMovieCompiledModel["drag"];

  /** Declared impact outcome, null when absent. */
  readonly outcome: IAutoMovieCompiledModel["contact"];
}

export namespace IAutoMovieModelProducts {
  export interface ILayer {
    readonly id: string;
    readonly cut: IAutoMovieGarmentCut;
    readonly surface: IAutoMovieSoftBodySurface;
  }

  /** A rest contact on a named surface. */
  export interface IContact {
    /** Qualified contact id. */
    readonly id: string;
    /** Qualified carrying part. */
    readonly part: string;
    /** Position in model metres. */
    readonly point: IAutoMovieVector3;
    /** Outward unit direction in model coordinates. */
    readonly normal: IAutoMovieVector3;
  }

  /** A forest joint, following Drake multibody/topology/spanning_forest.cc. */
  export interface IJoint {
    /** Qualified joint id. */
    readonly id: string;
    /** Preceding joint, or null at the model root. */
    readonly parent: string | null;
    /** Original mechanism. */
    readonly kind: IAutoMovieModelJoint["kind"];
    /** Joint to parent at rest, metres and unit scale. */
    readonly rest: IAutoMovieTransform;
    /** Ordered motion coordinates. */
    readonly axes: readonly IAxis[];
    /** Rigidly attached parts, excluding child joints. */
    readonly parts: readonly string[];
  }

  /** Keep whole turns as in build123d src/build123d/joints.py:848–878. */
  export interface IAxis {
    /** Coordinate name within this joint. */
    readonly channel: string;
    /** Unit vector in joint-local rest coordinates. */
    readonly direction: IAutoMovieVector3;
    /** Linear translation or positive right-handed angle. */
    readonly unit: "m" | "deg";
    /** Inclusive travel in the stated unit, null only for free rotation. */
    readonly range: readonly [number, number] | null;
  }
}
