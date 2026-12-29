# Bind a declaration

Check the structure of every choice group, including untaken groups. Solve only what determines the choice and what the selected group requires.

Make the smallest structural correction. Use the nearest value in range or omit the faulty field before omitting its statement. Compile the remaining statements without restarting staging.

Report each error as a finding at its [source](../../../../../.agents/skills/development/convention.md#static-errors). Identify each correction or omission and its cause. Pass the best available result and its findings to the next stage.

Resolve mutually dependent poses in one query. If a dependency cycle remains unresolved, omit the edge that closes it and report the entire cycle.
