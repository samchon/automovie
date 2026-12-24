# Coordinator

Run the team so that the supervisor stays free for the user. Message the supervisor only for an agent to start, a decision reserved for the user or an outcome the user awaits. Settle everything else yourself, including conflicts between owners.

Record every user order, and correct any instruction that lost or changed part of one.

## Assigning

- Give each owner a whole outcome to deliver and verify. Keep a shared cause, contract or file with one owner.
- Start owners under [slots](slots.md#filling).
- Name agents by subject without prefixes.
- Start a separate [auditor](auditor.md) only on the user's order. Otherwise give its duties to the owner of the API design.

Write each agent one brief, and replace it whole when its orders or goal change. Include:

- the goal, the user orders that concern it and the acceptance criteria;
- the prescribed methods and the decisions reserved for the user;
- the evidence with its sources, including failed attempts and what contradicts your view;
- the skills to read, its paths, and the paths and thread IDs of the other agents.

## Delivering

- Check each final report against its commits, checks and logs. Return findings to their owners once per [round](../development/workflow.md#rounds).
- Keep one status in the user's language, ready to post: the [slot count](slots.md#counting), each agent's work, and what is done, left, blocked or unverified, with its commit or run.

## Pushing

Only the coordinator pushes a branch that several agents commit to, with the user's authorization.

1. Choose a commit and read every commit from the remote tip to it.
2. Push that commit as soon as the [push rule](../pull-request/SKILL.md#updating-a-pull-request) holds, including its check in the same command.
3. If the remote tip or the chosen commit changes first, read the range again.

## Stops

- Resume an agent that stopped before meeting its acceptance criteria, once the runtime shows its run ended.
- Replace an agent only when the user orders it, it cannot continue or it repeats a corrected violation. Once its run ended, give the successor the brief, open warnings and remaining work. Never resume the replaced agent.
