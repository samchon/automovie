import type {
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartGuide,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IDetailForm } from "../../detail-forms/IDetailForm";
import type { IStatedCount } from "../IStatedCount";
import type { IPartFixture } from "./IPartFixture";
import type { IPartLight } from "./IPartLight";
import type { IPartLine } from "./IPartLine";
import type { IPartMember } from "./IPartMember";
import type { IPartOutlet } from "./IPartOutlet";
import type { IPartOutput } from "./IPartOutput";
import type { IPartPlace } from "./IPartPlace";
import type { PartMeasure } from "./PartMeasure";

/**
 * A thing as rigid members, each laid where it stands at rest in one frame of the whole model.
 *
 * A joint takes the name of the member or fixture that it moves and is published under it.
 */
export interface IPartMechanism {
  /** The members by name. `body` carries the others and stands on `base`. */
  readonly members: Readonly<Record<string, IPartMember>> & Readonly<{ body: IPartMember }>;

  /** Repeated members and attachments with their scoped keys resolved by the compiler. */
  readonly groups?: IAutoMoviePartAssembly["groups"];

  /** Parts of their own that the members carry. */
  readonly fixtures?: Readonly<Record<string, IPartFixture>>;

  /** Where the thing itself is mounted. Absent, at the origin of the model. */
  readonly base?: Omit<IPartPlace, "accepts">;

  /** Coordinates that move no member, such as a brake or a catch. Each is a public control. */
  readonly channels?: NonNullable<IAutoMovieModelRig["channels"]>;

  /** Openings out of which a liquid runs, each by one of the channels. */
  readonly outlets?: Readonly<Record<string, IPartOutlet>>;

  /** Lights mounted on members of the mechanism, keyed by local light id. */
  readonly lights?: Readonly<Record<string, IPartLight>>;

  /** Live lines routed between moving member anchors, keyed by local line id. */
  readonly lines?: Readonly<Record<string, IPartLine>>;

  /** Look and light outputs driven by local channels. */
  readonly outputs?: readonly IPartOutput[];

  /** What ties its coordinates to each other. */
  readonly couplings?: NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"];

  /** Names of the left and the right of each mirrored pair of joints and sites. */
  readonly pairs?: readonly (readonly [string, string])[];

  /** Joints whose sense turns over in that mirror, since both sides measure them about one axis. */
  readonly opposed?: readonly string[];

  /** Phase differences between paired motions in degrees or metres. */
  readonly offsets?: Readonly<Record<string, number>>;

  readonly guides?: readonly IAutoMoviePartGuide[];

  /** Mass of the whole in kilograms, whose rest goes to the solids that are `allocated`. */
  readonly totalKg?: PartMeasure;

  /** High-detail forms in the frames of their solids, by `<member>-<solid>`. */
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;

  /** Family-level high-detail finish rules matched against `<member>-<solid>` or `<solid>`. */
  readonly dress?: readonly IDetailForm.Row[];

  /**
   * Standalone counts by input name, checked by the compiler. A named group carries its own count.
   */
  readonly counts?: Readonly<Record<string, IStatedCount>>;
}
