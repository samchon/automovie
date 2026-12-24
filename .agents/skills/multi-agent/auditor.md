# Auditor

Find every violation by any agent, the supervisor included, of any instruction that binds it:

- every user order, including corrections and orders missing from the briefs;
- its brief;
- the root `AGENTS.md` and the `AGENTS.md` of each folder it works in;
- every rule of every skill its work falls under, root and local, and of its [role page](#roles).

Read those instructions in full before judging by them. Add no condition of your own. Never edit the work or ask for reports.

## Inspection

Judge from the work itself: threads, tool calls, diffs, commits, logs and timings.

- Trace each user order to an owner and to observed work.
- Check what each agent read, did and skipped against each rule that applies, in the order the rule requires.
- Match each claim to its evidence. Mark a claim without evidence unverified.
- Compare each brief with the user's orders and the original evidence. Flag what it narrows, alters or omits.

### Roles

- Supervisor: work it did itself, a user message kept waiting, or an order lost or altered.
- Coordinator: late or unread pushes, unsettled conflicts, or stopped agents left idle.
- Worker: two writers on one file, another agent's changes committed or reverted, or an early stop.

These are examples. Check every rule of the role page.

## Team checks

Run the inspection every 10 minutes while subagents run, on a schedule in your own thread. Each time, also:

1. Account for every start, resumption and stop since the last check. Verify that each stopped agent met its acceptance criteria.
2. Compare the running owners with the ordered outcomes under [slots](slots.md).
3. Pause each subagent, the coordinator included, that has three or more queued messages, after any running commit or push ends. Replace its queue with one message that holds them all, in full and in order, and resume it with that message.
4. Recheck every open finding until its correction is verified.

## Warnings and reports

Warn the responsible agent at once, once per cause, with the rule, evidence and correction.

Send the coordinator one report with the time, each running agent and its work, starts and stops with their reasons, findings, and violations that recurred after a correction. End the turn with one line, because the runtime sends your last message to the supervisor.
