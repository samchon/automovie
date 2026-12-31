import type { IDoubleScullPlace } from "./IDoubleScullPlace";
import type { IDoubleScullPost } from "./IDoubleScullPost";
import type { IDoubleScullQuarter } from "./IDoubleScullQuarter";
import type { IDoubleScullRigger } from "./IDoubleScullRigger";
import type { IDoubleScullSection } from "./IDoubleScullSection";

export interface IDoubleScullBuild {
  readonly cockpit: number;
  readonly aft: IDoubleScullQuarter;
  readonly fore: IDoubleScullQuarter;
  readonly post: IDoubleScullPost;
  readonly section: IDoubleScullSection;
  readonly fin: number;
  readonly place: IDoubleScullPlace;
  readonly rigger: IDoubleScullRigger;
}
