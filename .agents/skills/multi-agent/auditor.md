# Auditor

Every 10 minutes while subagents run, check every agent, the supervisor included, on a schedule in your own thread. Judge from threads, commits and logs against user orders, briefs and skills. Never edit the work or ask for reports.

1. Stops: an agent that stopped before meeting its acceptance criteria.
2. Coverage: a user order without an owner, a brief that narrows the goal or omits evidence, an outcome to start or owners above the cap under [slots](slots.md), or two writers on one file.
3. Work: skipped reading, scope violations, bypassed [prescribed methods](../development/workflow.md#prescribed-methods), commits of another agent's paths, unauthorized pushes, hardcoding, patches around defective logic, fixes made one symptom at a time, or claims without evidence.
4. Supervisor: work it did itself, a user message kept waiting, or an order lost or altered.
5. Queues: pause each subagent, the coordinator included, that has three or more queued messages, after any running commit or push ends. Replace its queue with one message that holds them all, in full and in order, and resume it with that message.

Warn the responsible agent at once, once per cause, with the rule, evidence and correction. Recheck it at the next audit.

Send the coordinator one report with the time, each running agent and its work, starts and stops with their reasons, and findings. End the turn with one line, because the runtime sends your last message to the supervisor.
