import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeCarriage as Carriage } from "../../models/vehicles/land/AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart as Cart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot as Chariot } from "../../models/vehicles/land/AutoMovieArchetypeChariot";
import { AutoMovieArchetypeDragged as Dragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeHorseCart as HorseCart } from "../../models/vehicles/land/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber as Limber } from "../../models/vehicles/land/AutoMovieArchetypeLimber";
import { AutoMovieArchetypeLugWrench as LugWrench } from "../../models/vehicles/land/AutoMovieArchetypeLugWrench";
import { AutoMovieArchetypeRickshaw as Rickshaw } from "../../models/vehicles/land/AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeServiceJack as ServiceJack } from "../../models/vehicles/land/AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel as ServiceWheel } from "../../models/vehicles/land/AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeShoppingTrolley as ShoppingTrolley } from "../../models/vehicles/land/AutoMovieArchetypeShoppingTrolley";
import { AutoMovieArchetypeWagon as Wagon } from "../../models/vehicles/land/AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelFastener as WheelFastener } from "../../models/vehicles/land/AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub as WheelHub } from "../../models/vehicles/land/AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelbarrow as Wheelbarrow } from "../../models/vehicles/land/AutoMovieArchetypeWheelbarrow";
import { AutoMovieArchetypeWheelchair as Wheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import type { IArchetypeCase } from "../cases/IArchetypeCase";
import { CART_INPUTS } from "../cases/internal/CART_INPUTS";
import { CART_SPECIMENS } from "../cases/internal/CART_SPECIMENS";
import type { IArchetypeFamily } from "../cases/internal/IArchetypeFamily";

interface ISpecimen {
  readonly create: (options: Detail.IOptions) => IAutoMovieModelDeclaration;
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
        create: (options: Detail.IOptions): IAutoMovieModelDeclaration => family.create({ ...options }, 1),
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
  const measured: Pick<Cart.IParams, "measurements"> = { measurements: CART_SPECIMENS };
  add("Cart-own", (options: Detail.IOptions): IAutoMovieModelDeclaration => Cart.create({
    kind: "own", carrier: { axles: 1, body: "bed", draught: "hands" },
    mass: 40, wheelDiameter: 0.7, track: 1.1, length: 1.2, width: 0.7, bedDepth: 0.25,
    gripHeight: 0.9, gripLength: 0.3, shaftSpacing: 0.55, shaftLength: 0.9, ...options,
  }), middle, end);
  add("HorseCart", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    HorseCart.create({ ...CART_INPUTS.cart, ...measured, ...options }, 7), middle, end);
  add("Chariot", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    Chariot.create({ ...CART_INPUTS.chariot, ...options }, 7), middle, end);
  add("Rickshaw", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    Rickshaw.create({ ...CART_INPUTS.rickshaw, ...measured, ...options }, 7), middle, end);
  add("Carriage", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    Carriage.create({ ...CART_INPUTS.carriage, ...measured, ...options }, 7),
    { leftDoor: 45, rightDoor: 45, frontAxle: 20 }, { leftDoor: 90, rightDoor: 90, frontAxle: 40 });
  add("Limber", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    Limber.create(options, 7), { ...middle, chest: 45 }, { ...end, chest: 90 });
  add("Wagon", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    Wagon.create(options, 7), { frontLeftSpin: 180, rearLeftSpin: 180 }, { frontLeftSpin: 360, rearLeftSpin: 360 });
  add("ShoppingTrolley", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    ShoppingTrolley.create({ ...CART_INPUTS.trolley, ...options }, 7),
    { frontLeftSwivel: 90, frontLeftSpin: 180 }, { frontLeftSwivel: 180, frontLeftSpin: 360 });
  add("Wheelbarrow", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    Wheelbarrow.create({ ...CART_INPUTS.wheelbarrow, ...options }, 7), { wheelSpin: 180 }, { wheelSpin: 360 });

  for (const kind of ["selfPropelled", "transport"] as const)
    add(`Wheelchair-${kind}`, (options: Detail.IOptions): IAutoMovieModelDeclaration =>
      Wheelchair.create({ kind, swingAwayFootplates: true, ...options }, 1),
      { ...middle, footplateHingeLeft: 45, footplateHingeRight: 45 },
      { ...end, footplateHingeLeft: 90, footplateHingeRight: 90 });
  const implementsByKind: readonly Dragged.IParams[] = [
    { kind: "log", ...Dragged.REFERENCE.log },
    { kind: "harrow", ...Dragged.REFERENCE.harrow },
    { kind: "plough", ...Dragged.REFERENCE.plough },
    { kind: "sledge", ...Dragged.REFERENCE.sledge },
  ];
  for (const params of implementsByKind)
    add(`Dragged-${params.kind}`, (options: Detail.IOptions): IAutoMovieModelDeclaration =>
      Dragged.create({ ...params, ...options }));

  add("WheelHub", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    WheelHub.create({ ...WheelHub.REFERENCE, ...options }), { spin: 90 }, { spin: 180 });
  add("WheelFastener", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    WheelFastener.create({ ...WheelFastener.REFERENCE, ...options }), { turn: 45 }, { turn: 90 });
  add("LugWrench", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    LugWrench.create({ ...LugWrench.REFERENCE, ...options }));
  add("ServiceWheel", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    ServiceWheel.create({ ...ServiceWheel.REFERENCE, ...options }));
  add("ServiceJack", (options: Detail.IOptions): IAutoMovieModelDeclaration =>
    ServiceJack.create({ ...ServiceJack.REFERENCE, sizes: { jackLift: 0.09, jackRise: 0.03 }, ...options }),
    { turn: 540 }, { turn: 1080 });
  return paired;
}
