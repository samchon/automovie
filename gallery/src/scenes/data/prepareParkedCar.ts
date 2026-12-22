import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { GALLERY_CARS } from "./GALLERY_CARS";

const PARKED_SPECS = {
  van: { kind: "van", ...GALLERY_CARS.van },
  pickup: { kind: "pickup", ...GALLERY_CARS.pickup },
} as const satisfies Record<"van" | "pickup", Omit<AutoMovieArchetypeCar.IParams, "location">>;

/** Bind the loading scene's parked vehicle and read its closed and open contacts. */
export function prepareParkedCar(
  kind: "van" | "pickup",
  x: number,
  compiler?: AutoMovieCompiler,
): prepareParkedCar.IContacts {
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  try {
    const declaration = AutoMovieArchetypeCar.create({
      ...PARKED_SPECS[kind],
      id: kind,
      location: { file: "gallery/src/scenes/data/prepareParkedCar.ts", line: 19, column: 25 },
    });
    const prepared = session.model.prepare({
      ...declaration, draw: { ...declaration.draw, unseeded: "midpoint" },
    }, { tables: ["pose"], sites: [] });
    if (!prepared.success) throw new Error(prepared.errors.map((error) => error.reason).join("\n"));
    const reader: IAutoMovieModelReader = prepared.value;
    function pose(state: IAutoMovieModelReader.IState): readonly IAutoMovieAffordance[] {
      const result = reader.read({ type: "pose", state });
      if (!result.success) throw new Error(result.errors.map((error) => error.reason).join("\n"));
      return result.value.affordances;
    }
    function contact(points: readonly IAutoMovieAffordance[], id: AutoMovieArchetypeCar.Affordance): IAutoMovieAffordance {
      const point = points.find((item) => item.id === id);
      if (point === undefined) throw new Error(`Missing ${kind} contact ${id}`);
      return point;
    }
    const rest = pose({});
    return {
      travel(id) {
        const travel = contact(rest, id).travel;
        if (travel === undefined || travel === null) throw new Error(`Missing ${kind} travel ${id}`);
        return travel;
      },
      at(state) {
        const points = state === undefined ? rest : pose(state);
        return (id): IAutoMovieVector3 => {
          const point = contact(points, id).frame.translation;
          return { ...point, x: x + point.x };
        };
      },
    };
  } finally {
    if (owned) session.close();
  }
}

export namespace prepareParkedCar {
  export interface IContacts {
    travel(id: AutoMovieArchetypeCar.Affordance): number;
    at(state?: IAutoMovieModelReader.IState): (id: AutoMovieArchetypeCar.Affordance) => IAutoMovieVector3;
  }
}
