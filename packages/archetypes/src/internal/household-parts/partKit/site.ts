import type { M } from "./M";
import type { Surface } from "./Surface";
import type { Xyz } from "./Xyz";
import { facing } from "./facing";

/** A contact site at a stated frame and surface. */
export function site(
  xyz: Xyz,
  out: Xyz,
  surface: Surface["surface"],
  more?: Readonly<{
    along?: Xyz;
    material?: string;
    width?: M;
    depth?: M;
    height?: M;
  }>,
): Surface {
  return {
    frame: facing(xyz, out, more?.along),
    surface,
    ...(more?.material === undefined ? {} : { material: more.material }),
    ...(more?.width === undefined ? {} : { width: more.width }),
    ...(more?.depth === undefined ? {} : { depth: more.depth }),
    ...(more?.height === undefined ? {} : { height: more.height }),
  };
}
