import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IPreparedModelArticulation } from "../articulated-placement/IPreparedModelArticulation";
import type { IArchetypeCylinderRim } from "../path-clearance/IArchetypeCylinderRim";
import type { IArchetypeMassArithmeticNormalizationResult } from "../physical-properties/IArchetypeMassArithmeticNormalizationResult";
import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";
import type { IResolvedArchetypeMasses } from "../physical-properties/IResolvedArchetypeMasses";
import type { ICarPlanParts } from "./ICarPlanParts";
import type { layoutCarCabin } from "./layoutCarCabin";

/** Independent streams in the same order as the direct body recipe. */
export interface ICarPlanOutputs extends Record<
  "frontAxes" | "roofAxes" | "rearBodyAxes" | "wheelsAxes" | "doorsAxes" |
  "seatsAxes" | "steeringAxes" | "pedalsAxes",
  readonly NonNullable<IPlacedArchetypeSolid["axes"]>[]
> {
  firewall: number;
  cabin: ReturnType<typeof layoutCarCabin>;
  front: ICarPlanParts;
  roof: ICarPlanParts;
  rearBody: ICarPlanParts;
  wheels: ICarPlanParts;
  doors: ICarPlanParts;
  seats: ICarPlanParts;
  steering: ICarPlanParts;
  pedals: ICarPlanParts;
  tyreRim: IArchetypeCylinderRim;
  steeringRim: IArchetypeCylinderRim;
  inventory: ICarPlanParts;
  /** Ordered principal bases for the tensor. Never written into an earlier inventory. */
  axes: readonly NonNullable<IPlacedArchetypeSolid["axes"]>[];
  /** Shared by normalization and centre calculation, in publication order. */
  weights: readonly number[];
  normalization: IArchetypeMassArithmeticNormalizationResult;
  centre: Car.IOutputs["centerOfMass"];
  mass: IResolvedArchetypeMasses;
  bonnetContacts: Car.IOutputs["affordance"][];
  rearContacts: Car.IOutputs["affordance"][];
  wheelContacts: Car.IOutputs["affordance"][];
  doorContacts: Car.IOutputs["affordance"][];
  seatContacts: Car.IOutputs["affordance"][];
  steeringContacts: Car.IOutputs["affordance"][];
  pedalContacts: Car.IOutputs["affordance"][];
  contacts: Car.IOutputs["affordance"][];
  articulation: IPreparedModelArticulation;
}
