import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartCourse,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCourse } from "../../templates/mechanisms/AutoMovieArchetypeCourse";

function copyRefs(
  entries: Readonly<Record<string, string>> | undefined,
): Record<string, IAutoMoviePartAssembly.ICourseRef> {
  const refs: Record<string, IAutoMoviePartAssembly.ICourseRef> = {};
  for (const [out, own] of Object.entries(entries ?? {}))
    refs[out] = { use: "member", name: own, each: "copy" };
  return refs;
}

/** Equal members along one course, at rest or travelling. */
export function declareCoursePart(input: AutoMovieArchetypeCourse.IInput): IAutoMoviePartAssembly {
  const course: IAutoMovieModelDeclaration.IBind<IAutoMoviePartCourse, string> = {
    ...input.course,
    ...(input.travel === undefined
      ? {}
      : {
          travels: {
            by: input.travel.control,
            step: input.travel.step,
            ...(input.travel.closed === undefined ? {} : { closed: input.travel.closed }),
          },
        }),
  };
  const member: IAutoMoviePartUse = "part" in input.member
    ? { ...input.member, course }
    : AutoMovieArchetypePart.use(input.member, { course });
  const uses: Record<string, IAutoMoviePartUse> = {
    origin: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: {
        frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
        accepts: "both",
      },
    })),
    member,
  };
  const ports: Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> = {
    base: AutoMovieArchetypePart.ref("origin", "base"),
    ...copyRefs(input.publish?.ports),
  };
  const sites = copyRefs(input.publish?.sites);
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    ...copyRefs(input.publish?.controls),
    ...(input.travel === undefined
      ? {}
      : { [input.travel.control]: { channel: input.travel.control } }),
  };
  const bands = copyRefs(input.publish?.bands);
  return AutoMovieArchetypePart.assemble({
    base: "origin",
    uses,
    joins: {},
    ports,
    ...(Object.keys(sites).length ? { sites } : {}),
    ...(Object.keys(controls).length ? { controls } : {}),
    ...(Object.keys(bands).length ? { bands } : {}),
    ...(input.draw === undefined ? {} : { draw: input.draw }),
    ...(input.ground === undefined ? {} : { ground: input.ground }),
    ...(input.travel === undefined
      ? {}
      : {
          rig: {
            channels: [{
              id: input.travel.control,
              unit: input.travel.unit,
              range: input.travel.range,
              rest: input.travel.rest,
            }],
          },
        }),
  });
}
