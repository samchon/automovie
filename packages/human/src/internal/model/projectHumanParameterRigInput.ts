import type { humanParameterRig } from "./humanParameterRig";

/**
 * Project Human parameters strictly to fields read by `humanParameterRig`.
 *
 * Omits unread ear surface details and unused head arc/submental/cervical-arrow
 * fields so appearance or unrelated surface edits never invalidate the cached
 * or stored calibration.
 */
export function projectHumanParameterRigInput(
  input: humanParameterRig.IInput,
): humanParameterRig.IInput {
  const {
    earPair: _earPair,
    bitragionMentonArc: _bitragionMentonArc,
    bitragionSubnasaleArc: _bitragionSubnasaleArc,
    submentalInclination: _submentalInclination,
    tragionSubnasaleDepth: _tragionSubnasaleDepth,
    tragionGnathionDepth: _tragionGnathionDepth,
    bitragionCoronalArc: _bitragionCoronalArc,
    cervicalArrowApexBehindTragion: _cervicalArrowApexBehindTragion,
    cervicalArrowApexBelowTragion: _cervicalArrowApexBelowTragion,
    ...rigHead
  } = input.head;
  return {
    body: input.body,
    head: rigHead,
    ...(input.extremities === undefined
      ? {}
      : { extremities: input.extremities }),
  };
}
