import type { IAssemblyContactClearance } from "./IAssemblyContactClearance";
import type { IAssemblyContactJoin } from "./IAssemblyContactJoin";

/** A solid needs analytic geometry or an admitted cell. A collider may be a proxy. */
export type IAssemblyContactRelation = IAssemblyContactJoin | IAssemblyContactClearance;
