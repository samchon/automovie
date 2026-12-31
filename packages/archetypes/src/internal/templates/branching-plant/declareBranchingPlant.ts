import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeBeam } from "../../../primitives/media/AutoMovieArchetypeBeam";
import { AutoMovieArchetypeCluster } from "../../../primitives/shapes/AutoMovieArchetypeCluster";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeBranchingPlant } from "../../../templates/mechanisms/AutoMovieArchetypeBranchingPlant";

/** Compose a wind-loaded trunk, a rooted branch course and a scattered crown. */
export function declareBranchingPlant(
  input: AutoMovieArchetypeBranchingPlant.IInput,
): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {
    [input.base]: AutoMovieArchetypePart.use(AutoMovieArchetypeBeam.part(input.trunk)),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const variants: IAutoMoviePartAssembly.IVariant[] = [];

  const addUse = (name: string, use: IAutoMoviePartUse): void => {
    if (Object.hasOwn(uses, name)) {
      variants.push({ when: [], uses: { [name]: use } });
    } else {
      Object.defineProperty(uses, name, { value: use, enumerable: true, writable: true, configurable: true });
    }
  };

  const addJoin = (name: string, join: IAutoMoviePartAssembly["joins"][string]): void => {
    if (Object.hasOwn(joins, name)) {
      variants.push({ when: [], joins: { [name]: join } });
    } else {
      Object.defineProperty(joins, name, { value: join, enumerable: true, writable: true, configurable: true });
    }
  };

  if (input.crown !== undefined) {
    addUse("crown", AutoMovieArchetypePart.use(AutoMovieArchetypeCluster.loose(input.crown)));
    addJoin(
      "crown",
      AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(input.base, "top"),
        AutoMovieArchetypePart.ref("crown", "base"),
      ),
    );
  }

  if (input.branches !== undefined) {
    const branch = input.branches;
    const { type: _type, ...rest } = branch.part;
    const rootSite = AutoMovieArchetypeContact.of({
      frame: branch.load.frame,
      shape: { type: "point" },
      bears: AutoMovieArchetypeContact.bears({
        rupture: branch.load.rupture,
        root: branch.load.root,
      }),
    });
    const leaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      ...rest,
      sites: { ...(rest.sites ?? {}), [branch.load.site]: rootSite },
    });
    const course = AutoMovieArchetypeCourse.part({
      member: leaf,
      course: branch.course,
      ...(branch.travel === undefined ? {} : { travel: branch.travel }),
    });
    addUse("branches", AutoMovieArchetypePart.use(course));
    addJoin(
      "branches",
      AutoMovieArchetypePart.fixed(
        branch.at,
        AutoMovieArchetypePart.ref("branches", "base"),
      ),
    );
  }

  return AutoMovieArchetypePart.assemble({
    base: input.base,
    uses,
    joins,
    ...(input.publish?.ports === undefined ? {} : { ports: input.publish.ports }),
    ...(input.publish?.controls === undefined ? {} : { controls: input.publish.controls }),
    ...(input.publish?.sites === undefined ? {} : { sites: input.publish.sites }),
    ...(input.publish?.bands === undefined ? {} : { bands: input.publish.bands }),
    ...(input.draw === undefined ? {} : { draw: input.draw }),
    ...(input.ground === undefined ? {} : { ground: input.ground }),
    ...(input.publish?.totalKg === undefined ? {} : { totalKg: input.publish.totalKg }),
    ...(input.publish?.rig === undefined ? {} : { rig: input.publish.rig }),
    ...(variants.length ? { variants } : {}),
  });
}
