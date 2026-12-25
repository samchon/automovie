import * as ts from "typescript/ast";

/** Collect every name that a variable declaration binds. */
export function collectBindingNames(
  name: ts.BindingName,
  names: ts.Node[],
): void {
  if (ts.isIdentifier(name)) names.push(name);
  else
    for (const element of name.elements)
      if (ts.isBindingElement(element) && element.name)
        collectBindingNames(element.name, names);
}
