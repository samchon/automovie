import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IPreparedModelArticulation } from "../articulated-placement/IPreparedModelArticulation";
import type { IArchetypeCylinderRim } from "../path-clearance/IArchetypeCylinderRim";
import type { IResolvedArchetypeMasses } from "../physical-properties/IResolvedArchetypeMasses";
import type { ISedanParts } from "./ISedanParts";
import type { layoutCarCabin } from "./layoutCarCabin";

/** Independent streams in the same order as the direct sedan recipe. */
export interface ISedanOutputs {
  firewall: number;
  cabin: ReturnType<typeof layoutCarCabin>;
  front: ISedanParts;
  roof: ISedanParts;
  boot: ISedanParts;
  wheels: ISedanParts;
  doors: ISedanParts;
  seats: ISedanParts;
  steering: ISedanParts;
  pedals: ISedanParts;
  tyreRim: IArchetypeCylinderRim;
  steeringRim: IArchetypeCylinderRim;
  inventory: ISedanParts;
  mass: IResolvedArchetypeMasses;
  bonnetContacts: Car.IOutputs["affordance"][];
  bootContacts: Car.IOutputs["affordance"][];
  wheelContacts: Car.IOutputs["affordance"][];
  doorContacts: Car.IOutputs["affordance"][];
  seatContacts: Car.IOutputs["affordance"][];
  steeringContacts: Car.IOutputs["affordance"][];
  pedalContacts: Car.IOutputs["affordance"][];
  contacts: Car.IOutputs["affordance"][];
  articulation: IPreparedModelArticulation;
}
