import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMovieConnectorCarriage,
  IAutoMovieMovablePanel,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { environmentWorldMatrices } from "../built-operation/environmentWorldMatrices";
import { elementSubtree } from "../built-topology/elementSubtree";
import type { IAppendCombinedStateDefectsAssignmentItem } from "./IAppendCombinedStateDefectsAssignmentItem";
import type { IAppendCombinedStateDefectsGroup } from "./IAppendCombinedStateDefectsGroup";
import type { IAppendCombinedStateDefectsOperation } from "./IAppendCombinedStateDefectsOperation";
import type { IAppendCombinedStateDefectsTrie } from "./IAppendCombinedStateDefectsTrie";
import { SHEAR_ADVICE } from "./SHEAR_ADVICE";
import { cannotRepresentWorldTrs } from "./cannotRepresentWorldTrs";

/*
 * Operations affecting an element share exactly one combination search. Only a scale that
 * differs by axis lets a turn below it shear, so nothing else is searched.
 */
export function appendCombinedStateDefects(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const operations: IAppendCombinedStateDefectsOperation[] = [];
  environment.openings.forEach(
    (member: IAutoMovieBuiltOpening, index: number): void => {
      if (member.operation === undefined) return;
      operations.push({
        member,
        states: member.operation.states,
        current: member.operation.state,
        path: `${root}.openings[${index}].operation.states`,
        affected: elementSubtree(
          environment.elements,
          member.operation.panels.map(
            (panel: IAutoMovieMovablePanel): string => panel.element,
          ),
        ),
      });
    },
  );
  environment.connectors.forEach(
    (member: IAutoMovieBuiltConnector, index: number): void => {
      if (member.operation === undefined) return;
      operations.push({
        member,
        states: member.operation.states,
        current: member.operation.state,
        path: `${root}.connectors[${index}].operation.states`,
        affected: elementSubtree(
          environment.elements,
          member.operation.carriages.map(
            (carriage: IAutoMovieConnectorCarriage): string => carriage.element,
          ),
        ),
      });
    },
  );
  const groups: IAppendCombinedStateDefectsGroup[] = [];
  const trie: IAppendCombinedStateDefectsTrie = {
    children: new Map(),
    group: undefined,
  };
  const uneven: ReadonlySet<string> = new Set(elementSubtree(
    environment.elements,
    environment.elements
      .filter(({ transform: { scale } }: IAutoMovieBuiltElement): boolean =>
        scale.x !== scale.y || scale.y !== scale.z)
      .map(({ id }: IAutoMovieBuiltElement): string => id),
  ));
  for (const element of environment.elements) {
    if (!uneven.has(element.id)) continue;
    const indexes: number[] = [];
    operations.forEach(
      (operation: (typeof operations)[number], index: number): void => {
        if (operation.affected.includes(element.id)) indexes.push(index);
      },
    );
    if (indexes.length < 2) continue;
    let node: IAppendCombinedStateDefectsTrie = trie;
    for (const index of indexes) {
      let child: IAppendCombinedStateDefectsTrie | undefined =
        node.children.get(index);
      if (child === undefined) {
        child = { children: new Map(), group: undefined };
        node.children.set(index, child);
      }
      node = child;
    }
    if (node.group === undefined) {
      node.group = { indexes, elements: [element.id] };
      groups.push(node.group);
    } else node.group.elements.push(element.id);
  }
  for (const group of groups) {
    const selected: Map<
      IAutoMovieBuiltOpening | IAutoMovieBuiltConnector,
      string
    > = new Map();
    function visit(depth: number, changed: number): void {
      if (depth < group.indexes.length) {
        const operation: (typeof operations)[number] =
          operations[group.indexes[depth]!]!;
        for (const state of operation.states) {
          selected.set(operation.member, state.id);
          visit(depth + 1, changed + Number(state.id !== operation.current));
        }
        selected.delete(operation.member);
        return;
      }
      if (changed < 2) return;
      const matrices: number[][] = environmentWorldMatrices(
        environment,
        (member: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector): string =>
          selected.get(member) ?? member.operation!.state,
      );
      for (const element of group.elements)
        if (
          cannotRepresentWorldTrs(
            matrices[
              environment.elements.findIndex(
                (candidate: IAutoMovieBuiltElement): boolean =>
                  candidate.id === element,
              )
            ]!,
          )
        ) {
          const assignment: IAppendCombinedStateDefectsAssignmentItem[] =
            group.indexes.map(
              (index: number): { member: string; state: string } => ({
                member: operations[index]!.member.id,
                state: selected.get(operations[index]!.member)!,
              }),
            );
          collector.push(
            "type",
            operations[group.indexes[group.indexes.length - 1]!]!.path,
            `combined operating states ${JSON.stringify(assignment)} compose shear into element "${element}", ${SHEAR_ADVICE}`,
            assignment,
          );
          break;
        }
    }
    visit(0, 0);
  }
}
