import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IPasses } from "./IPasses";

/**
 * Let one request weigh the links of each rig once, for its sweeps, for its contacts and for whoever
 * asks beside them.
 *
 * The answers belong to the services of this request and go with them.
 */
export function bindWeights(
  { sweepTree, readContacts }: Pick<IPasses, "sweepTree" | "readContacts">,
): Required<Pick<IPasses, "sweepTree" | "readContacts" | "weighRig">> {
  const weighRig: Required<IPasses>["weighRig"] = prepareWeights();
  const read: IPasses["readContacts"] = (props) => readContacts({ weigh: weighRig, ...props });
  return {
    weighRig,
    readContacts: readContacts.prepareContactStage
      ? Object.assign(read, { prepareContactStage: readContacts.prepareContactStage })
      : read,
    sweepTree: (props) => {
      if (!props.want.mass || props.masses !== undefined) return sweepTree(props);
      const { masses, findings } = weighRig(props.rig);
      const swept: ReturnType<typeof sweepTree> = sweepTree({ ...props, masses });
      // A sweep does not speak of masses that it is given, so its answer stays that of a lone one.
      return findings.length === 0
        ? swept
        : { ...swept, warnings: [...(swept.warnings ?? []), ...findings] };
    },
  };
}
