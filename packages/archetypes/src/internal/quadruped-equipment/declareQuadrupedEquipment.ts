import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
import type { IDeclareQuadrupedEquipmentProps } from "./IDeclareQuadrupedEquipmentProps";
import { declareQuadrupedPack } from "./declareQuadrupedPack";
import { declareQuadrupedYoke } from "./declareQuadrupedYoke";

/** The yoke on the neck and the pack frame on the trunk, where authored. */
export function declareQuadrupedEquipment(
  props: IDeclareQuadrupedEquipmentProps,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { yoke, pack } = props.params;
  const forms = [
    ...(yoke === undefined ? [] : [declareQuadrupedYoke(props, yoke)]),
    ...(pack === undefined ? [] : [declareQuadrupedPack(props, pack)]),
  ];
  const onNeck: readonly string[] = forms.flatMap(
    ({ carried }) => carried?.neck ?? [],
  );
  return {
    parts: forms.flatMap(({ parts }) => parts),
    connections: forms.flatMap(({ connections }) => connections ?? []),
    fits: forms.flatMap(({ fits }) => fits ?? []),
    sites: forms.flatMap(({ sites }) => sites ?? []),
    ...(onNeck.length === 0 ? {} : { carried: { neck: onNeck } }),
  };
}
