import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeCarriage } from "../../models/vehicles/land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot } from "../../models/vehicles/land/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeHorseCart } from "../../models/vehicles/land/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber } from "../../models/vehicles/land/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeLugWrench } from "../../models/vehicles/land/AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeRickshaw } from "../../models/vehicles/land/AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeServiceJack } from "../../models/vehicles/land/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel } from "../../models/vehicles/land/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon } from "../../models/vehicles/land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelFastener } from "../../models/vehicles/land/AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub } from "../../models/vehicles/land/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelbarrow } from "../../models/vehicles/land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import type { IArchetypeCase } from "../cases/IArchetypeCase";
import { CART_INPUTS } from "../cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../cases/internal/CART_SPECIMENS";
import type { IArchetypeFamily } from "../cases/internal/IArchetypeFamily";

interface ISpecimen {
  readonly create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration;
  readonly state?: IArchetypeCase.IBase["state"];
}

/** Keep the seed-one catalog views and pair both surfaces at each moving pose. */
export function landCaptureDetails(
  families: Readonly<Record<string, IArchetypeFamily>>,
): Readonly<Record<string, ISpecimen>> {
  const paired: Record<string, ISpecimen> = {};
  for (const [name, family] of Object.entries(families))
    if (name.startsWith("AutoMovieArchetypeCart/"))
      paired[name.replace("/", "-")] = {
        create: (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration => family.create({ ...options }, 1),
      };

  /** The first sample is the specimen's own rest pose. */
  function add(name: string, create: ISpecimen["create"], middle?: ISpecimen["state"], end?: ISpecimen["state"]): void {
    const key: string = `AutoMovieArchetype${name}`;
    paired[key] = { create };
    if (middle) paired[`${key}-middle`] = { create, state: middle };
    if (end) paired[`${key}-end`] = { create, state: end };
  }

  const middle: ISpecimen["state"] = { leftSpin: 180, rightSpin: 180 };
  const end: ISpecimen["state"] = { leftSpin: 360, rightSpin: 360 };
  const measured: Pick<AutoMovieArchetypeCart.IParams, "measurements"> = { measurements: CART_SPECIMENS };
  add("Cart-own", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration => AutoMovieArchetypeCart.create({
    kind: "own", carrier: { axles: 1, body: "bed", draught: "hands" },
    mass: 40, wheelDiameter: 0.7, track: 1.1, length: 1.2, width: 0.7, bedDepth: 0.25,
    gripHeight: 0.9, gripLength: 0.3, shaftSpacing: 0.55, shaftLength: 0.9, ...options,
  }), middle, end);
  add("HorseCart", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeHorseCart.create({ ...CART_INPUTS.cart, ...measured, ...options }, 7), middle, end);
  add("Chariot", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeChariot.create({ ...CART_INPUTS.chariot, ...options }, 7), middle, end);
  add("Rickshaw", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeRickshaw.create({ ...CART_INPUTS.rickshaw, ...measured, ...options }, 7), middle, end);
  add("Carriage", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeCarriage.create({ ...CART_INPUTS.carriage, ...measured, ...options }, 7),
    { leftDoor: 45, rightDoor: 45, frontAxle: 20 }, { leftDoor: 90, rightDoor: 90, frontAxle: 40 });
  add("Limber", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeLimber.create(options, 7), { ...middle, chest: 45 }, { ...end, chest: 90 });
  add("Wagon", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeWagon.create(options, 7), { frontLeftSpin: 180, rearLeftSpin: 180 }, { frontLeftSpin: 360, rearLeftSpin: 360 });
  add("ShoppingTrolley", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeShoppingTrolley.create({ ...CART_INPUTS.trolley, ...options }, 7),
    { frontLeftSwivel: 90, frontLeftSpin: 180 }, { frontLeftSwivel: 180, frontLeftSpin: 360 });
  add("Wheelbarrow", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeWheelbarrow.create({ ...CART_INPUTS.wheelbarrow, ...options }, 7), { wheelSpin: 180 }, { wheelSpin: 360 });

  for (const kind of ["selfPropelled", "transport"] as const)
    add(`Wheelchair-${kind}`, (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
      AutoMovieArchetypeWheelchair.create({ kind, swingAwayFootplates: true, ...options }, 1),
      { ...middle, footplateHingeLeft: 45, footplateHingeRight: 45 },
      { ...end, footplateHingeLeft: 90, footplateHingeRight: 90 });
  const implementsByKind: readonly AutoMovieArchetypeDragged.IParams[] = [
    { kind: "log", ...AutoMovieArchetypeDragged.REFERENCE.log },
    { kind: "harrow", ...AutoMovieArchetypeDragged.REFERENCE.harrow },
    { kind: "plough", ...AutoMovieArchetypeDragged.REFERENCE.plough },
    { kind: "sledge", ...AutoMovieArchetypeDragged.REFERENCE.sledge },
  ];
  for (const params of implementsByKind)
    add(`Dragged-${params.kind}`, (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
      AutoMovieArchetypeDragged.create({ ...params, ...options }));

  add("WheelHub", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeWheelHub.create({ ...AutoMovieArchetypeWheelHub.REFERENCE, ...options }), { spin: 90 }, { spin: 180 });
  add("WheelFastener", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeWheelFastener.create({ ...AutoMovieArchetypeWheelFastener.REFERENCE, ...options }), { turn: 45 }, { turn: 90 });
  add("LugWrench", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeLugWrench.create({ ...AutoMovieArchetypeLugWrench.REFERENCE, ...options }));
  add("ServiceWheel", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeServiceWheel.create({ ...AutoMovieArchetypeServiceWheel.REFERENCE, ...options }));
  add("ServiceJack", (options: AutoMovieArchetypeDetail.IOptions): IAutoMovieModelDeclaration =>
    AutoMovieArchetypeServiceJack.create({ ...AutoMovieArchetypeServiceJack.REFERENCE, sizes: { jackLift: 0.09, jackRise: 0.03 }, ...options }),
    { turn: 540 }, { turn: 1080 });
  return paired;
}
