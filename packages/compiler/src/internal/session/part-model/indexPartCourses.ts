import type { partCourseSegment } from "./partCourseSegment";

// An ordinary use name is always a string, including names with brackets or a leading NUL.
const COURSE = "\0course:";
const MARKER = "{" + JSON.stringify(COURSE) + ":";

export function indexPartCourses(
  keys: Iterable<string>,
  target: "binding" | "look",
): <T>(table: ReadonlyMap<string, T>, path: readonly string[]) => T | undefined {
  type Course = ReturnType<typeof partCourseSegment>;
  type Segment = string | Course;
  let parents: Map<string, Map<string, Course>> | undefined;
  return <T,>(table: ReadonlyMap<string, T>, path: readonly string[]): T | undefined => {
    if (table.size === 0) return undefined;
    const direct = table.get(JSON.stringify(path));
    if (direct !== undefined) return direct;
    if (parents === undefined) {
      parents = new Map();
      for (const key of keys) {
        if (!key.includes(MARKER)) continue;
        const segments = JSON.parse(key) as Segment[];
        for (let i = 1; i < segments.length; ++i) {
          const segment = segments[i]!;
          if (typeof segment === "string") continue;
          const parent = JSON.stringify(segments.slice(0, i));
          let courses: Map<string, Course> | undefined = parents.get(parent);
          if (courses === undefined) {
            courses = new Map();
            parents.set(parent, courses);
          }
          courses.set(segment[COURSE], segment);
        }
      }
    }
    if (parents.size === 0) return undefined;
    let template: Segment[] | undefined;
    for (let i = 1; i < path.length; ++i) {
      const label = path[i]!;
      const bracket = label.endsWith("]");
      if (!bracket && !/[0-9]$/u.test(label)) continue;
      const courses = parents.get(JSON.stringify((template ?? path).slice(0, i)));
      if (courses === undefined) continue;
      // A key can itself contain brackets, and a numbered use name can end in a digit.
      for (let j = label.length - 1; j > 0; --j) {
        if (bracket) {
          if (label[j] !== "[") continue;
        } else if (label[j]! < "0" || label[j]! > "9") break;
        const course = courses.get(label.slice(0, j));
        if (course === undefined) continue;
        if (course.first === null) {
          if (!bracket) continue;
        } else {
          if (bracket) continue;
          const suffix = label.slice(j);
          const ordinal = Number(suffix);
          if (String(ordinal) !== suffix || ordinal < course.first ||
            (course.count !== null && ordinal - course.first >= course.count)) continue;
        }
        template ??= [...path];
        template[i] = target === "look" ? course : course[COURSE];
        break;
      }
    }
    return template === undefined ? undefined : table.get(JSON.stringify(template));
  };
}
