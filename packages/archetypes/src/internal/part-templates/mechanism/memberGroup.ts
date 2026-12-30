import type { IAutoMoviePartAssembly, IAutoMoviePartFrameOnly } from "@automovie/interface";

import type { IPartMechanism } from "./IPartMechanism";
import { declareMechanismPart } from "./declareMechanismPart";

/**
 * Declare one member pattern in the enclosing mechanism's frame. The compiler binds the
 * scoped names, adds the pattern's mounts to the existing body and expands its joins.
 */
export function memberGroup(
  pattern: Pick<IPartMechanism, "members" | "couplings" | "pairs">,
): IAutoMoviePartAssembly.IGroupBody {
  const assembly = declareMechanismPart(pattern);
  const { body, ...uses } = assembly.uses;
  // declareMechanismPart always gives its body a frame and exports the frame's base.
  const frame = body!.part as IAutoMoviePartFrameOnly;
  const { base: _mount, ...mounts } = frame.ports;
  const { base: _base, ...ports } = assembly.ports!;
  const sides = assembly.rig?.symmetries?.[0];
  return {
    uses,
    joins: assembly.joins,
    ports,
    sites: assembly.sites,
    controls: assembly.controls,
    childPorts: { body: mounts },
    childSites: { body: frame.sites ?? {} },
    ...(pattern.couplings && { rig: { couplings: pattern.couplings } }),
    ...(sides && { symmetries: { sides: { parts: sides.parts } } }),
  };
}
