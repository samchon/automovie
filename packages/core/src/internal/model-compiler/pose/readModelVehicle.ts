import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieModelVehicle,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleOar,
  IAutoMovieVehicleRower,
} from "@automovie/interface";

import { createModelError } from "../createModelError";
import { deriveModelDimension } from "../deriveModelDimension";
import { measureModelAxle } from "../properties/measureModelAxle";

type Admission<T> = IAutoMovieResult<T, IAutoMovieArchetypeError, null>;
type Measure<Id extends string> = IAutoMovieModelVehicle.IMeasure<Id, string>;

/** What a vehicle command reads of a pose. */
export interface IModelVehicleRead {
  /** The family's name, which refusals carry. */
  readonly archetype: string;

  /** The model's dimensions, which a law reads. */
  readonly dimensions: Readonly<Partial<Record<string, number>>>;

  /** One affordance at the pose, or the finding on its id. */
  affordance(id: string): Admission<IAutoMovieAffordance>;

  /** Whether the model has the affordance. */
  has(id: string): boolean;
}

/**
 * The vehicle sheet a family's command reads from a pose of its model: each
 * measured value from the model's dimensions or from the joints and sites at
 * the pose.
 */
export function readModelVehicle<Id extends string>(
  read: IModelVehicleRead,
  command: IAutoMovieModelVehicle<Id>,
): Admission<IAutoMovieVehicle<Id> | IAutoMovieVehicle.ITowed<Id>> {
  if (command.type === "towed") return tow(read, command);
  const rowers: readonly IAutoMovieModelVehicle.IRower<Id, string>[] =
    command.type === "hull"
      ? (command.rowers ?? []).filter(({ oars }): boolean =>
          oars.every(({ sweep }): boolean => read.has(sweep)),
        )
      : [];
  // Every joint and site the command names is read once, and every missing one
  // is reported together.
  const named: Set<string> = new Set(
    [
      ...measures(command).flatMap((value): (string | undefined)[] =>
        typeof value === "number" || "law" in value
          ? []
          : [value.from, value.to],
      ),
      ...rowers.flatMap(({ oars }) =>
        oars.flatMap(({ dip, handle, tip }): string[] => [dip, handle, tip]),
      ),
    ].filter((id): id is string => id !== undefined),
  );
  const sites: Map<string, IAutoMovieAffordance> = new Map();
  const errors: IAutoMovieArchetypeError[] = [];
  for (const id of named) {
    const contact: Admission<IAutoMovieAffordance> = read.affordance(id);
    if (contact.success) sites.set(id, contact.value);
    else errors.push(...contact.errors);
  }
  if (errors.length !== 0) return { success: false, value: null, errors };

  const at = (id: string): IAutoMovieAffordance => sites.get(id)!;
  const measure = (value: Measure<Id>): number => {
    if (typeof value === "number") return value;
    if ("law" in value)
      return deriveModelDimension(
        value.law,
        read.dimensions as Readonly<Record<string, number>>,
      );
    const { along, from, to } = value;
    return (
      (to === undefined ? 0 : at(to).frame.translation[along]) -
      (from === undefined ? 0 : at(from).frame.translation[along])
    );
  };
  const wheels = (
    list: readonly IAutoMovieModelVehicle.IWheel<Id, string>[],
  ): IAutoMovieVehicle.IWheel<Id>[] =>
    list.map(
      ({ radius, ...wheel }): IAutoMovieVehicle.IWheel<Id> => ({
        ...wheel,
        radius: measure(radius),
      }),
    );
  switch (command.type) {
    case "ackermann":
      return {
        success: true,
        value: {
          ...command,
          wheelbase: measure(command.wheelbase),
          track: measure(command.track),
          rear: measure(command.rear),
          ratio: measure(command.ratio),
          lock: measure(command.lock),
          wheels: wheels(command.wheels),
        },
      };
    case "differential":
      return {
        success: true,
        value: {
          ...command,
          rear: measure(command.rear),
          wheels: wheels(command.wheels),
        },
      };
    case "two-wheel": {
      const { caster, ...rest } = command;
      return {
        success: true,
        value: {
          ...rest,
          wheelbase: measure(command.wheelbase),
          rear: measure(command.rear),
          ...(caster === undefined ? {} : { caster: measure(caster) }),
          wheels: wheels(command.wheels),
        },
      };
    }
    case "hull": {
      const { rowers: _, ...rest } = command;
      const seated: IAutoMovieVehicleRower<Id>[] = rowers.map(
        ({ oars, slide }): IAutoMovieVehicleRower<Id> => ({
          ...(slide === undefined ? {} : { slide }),
          oars: oars.map(
            ({ handle, tip, blade, ...links }): IAutoMovieVehicleOar<Id> => {
              const grip: IAutoMovieAffordance = at(handle);
              const edge: IAutoMovieAffordance = at(tip);
              return {
                ...links,
                lock: at(links.dip).frame.translation,
                handle: grip.frame.translation,
                grip: grip.length!,
                blade: {
                  tip: edge.frame.translation,
                  length: measure(blade),
                  depth: edge.depth!,
                  thickness: edge.width!,
                },
              };
            },
          ),
        }),
      );
      return {
        success: true,
        value: {
          ...rest,
          samples: command.samples.map(
            ({ x, y, z }): IAutoMovieVector3 => ({
              x: measure(x),
              y: measure(y),
              z: measure(z),
            }),
          ),
          ...(seated.length === 0 ? {} : { rowers: seated }),
        },
      };
    }
  }
}

/** Every measured value of a command other than a towed one. */
function measures<Id extends string>(
  command: Exclude<
    IAutoMovieModelVehicle<Id>,
    IAutoMovieModelVehicle.ITowed<Id>
  >,
): Measure<Id>[] {
  switch (command.type) {
    case "ackermann":
      return [
        command.wheelbase,
        command.track,
        command.rear,
        command.ratio,
        command.lock,
        ...command.wheels.map(({ radius }) => radius),
      ];
    case "differential":
      return [command.rear, ...command.wheels.map(({ radius }) => radius)];
    case "two-wheel":
      return [
        command.wheelbase,
        command.rear,
        ...(command.caster === undefined ? [] : [command.caster]),
        ...command.wheels.map(({ radius }) => radius),
      ];
    case "hull":
      return command.samples.flatMap(({ x, y, z }) => [x, y, z]);
  }
}

/**
 * A drawn carrier's sheet: its coupling, its axle with the wheels on it, and a
 * four-wheeler's turning front axle. Each axle's middle is measured on its two
 * spins and each wheel's radius is that middle's height.
 */
function tow<Id extends string>(
  read: IModelVehicleRead,
  command: IAutoMovieModelVehicle.ITowed<Id>,
): Admission<IAutoMovieVehicle.ITowed<Id>> {
  const { steered } = command;
  const four: boolean = read.has(steered.turn);
  const rearSpins: readonly [Id, Id] = four ? steered.rear : command.wheels;
  // A missing wheel is reported beside a missing coupling.
  const reads: Admission<IAutoMovieAffordance>[] = [
    command.coupling,
    ...rearSpins,
    ...(four ? steered.front : []),
  ].map((id) => read.affordance(id));
  const missing: IAutoMovieArchetypeError[] = reads.flatMap((one) =>
    one.success ? [] : one.errors,
  );
  if (missing.length !== 0)
    return { success: false, value: null, errors: missing };
  const [hitch, left, right, frontLeft, frontRight] = reads.map(
    (one) => one.value!,
  );
  const axle = (
    a: IAutoMovieAffordance,
    b: IAutoMovieAffordance,
    spins: readonly [Id, Id],
    pivot?: IAutoMovieAffordance,
  ): Admission<{
    axle: IAutoMovieVector3;
    wheels: IAutoMovieVehicle.IWheel<Id>[];
  }> => {
    const middle: Admission<IAutoMovieVector3> = measureModelAxle(
      read.archetype,
      a,
      b,
      pivot,
    );
    if (!middle.success) return middle;
    const radius: number = middle.value.y;
    return {
      success: true,
      value: {
        axle: middle.value,
        wheels: [
          { spin: spins[0], radius },
          { spin: spins[1], radius },
        ],
      },
    };
  };
  const coupling: IAutoMovieVector3 = { ...hitch!.frame.translation };
  const rear = axle(left!, right!, rearSpins);
  if (!four)
    return rear.success
      ? { success: true, value: { type: "towed", coupling, ...rear.value } }
      : rear;
  const turn: IAutoMovieAffordance = read.affordance(steered.turn).value!;
  const front = axle(frontLeft!, frontRight!, steered.front, turn);
  if (!rear.success || !front.success)
    return {
      success: false,
      value: null,
      errors: [
        ...(front.success ? [] : front.errors),
        ...(rear.success ? [] : rear.errors),
      ],
    };
  const lock: number | undefined = turn.travel;
  if (lock === undefined || lock <= 0)
    return {
      success: false,
      value: null,
      errors: [
        createModelError({
          kind: "articulation",
          archetype: read.archetype,
          axis: steered.turn,
          path: `${steered.turn}.travel`,
          value: lock,
          reason: "The front axle declares no positive steering lock",
          fix: "give the steering articulation its measured travel in degrees",
        }),
      ],
    };
  return {
    success: true,
    value: {
      type: "towed",
      coupling,
      ...rear.value,
      front: {
        pivot: { ...turn.frame.translation },
        turn: steered.turn,
        lock,
        ...(read.has(steered.pitch) ? { pitch: steered.pitch } : {}),
        wheels: front.value.wheels,
      },
    },
  };
}
